<?php

declare(strict_types=1);

use App\Enums\CampaignStatus;
use App\Enums\ContactStatus;
use App\Jobs\DialCampaignJob;
use App\Models\Agent;
use App\Models\Campaign;
use App\Models\CampaignContact;
use App\Models\Organization;
use App\Models\User;
use App\Services\FakeDialer;
use App\Services\WalletService;
use Database\Seeders\RolesAndPermissionsSeeder;
use Database\Seeders\UserSeeder;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Queue;

beforeEach(function () {
    $this->seed([RolesAndPermissionsSeeder::class, UserSeeder::class]);
});

test('campaign upload validates e164, deduplicates, and blocks numbers in active org campaigns', function () {
    $support = User::where('email', 'support@callforce.test')->firstOrFail();
    $org = Organization::factory()->create();
    $agent1 = Agent::factory()->for($org)->create();
    $agent2 = Agent::factory()->for($org)->create();

    $activeCampaign = Campaign::factory()->for($org)->for($agent1)->create([
        'status' => CampaignStatus::Running,
    ]);
    CampaignContact::factory()->for($activeCampaign)->create([
        'phone_e164' => '+14155550101',
        'status' => ContactStatus::Pending,
    ]);

    $csvContent = implode("\n", [
        'phone,name,context,company',
        '+14155550101,Blocked User,Active elsewhere,Acme',
        '+14155550102,Alice,Lead 1,Beta',
        '+14155550102,Alice Duplicate,Lead 1 dup,Beta',
        'invalid-phone,Bad Row,Invalid,Gamma',
        '+14155550103,Bob,Lead 2,Delta',
    ]);

    $file = UploadedFile::fake()->createWithContent('contacts.csv', $csvContent);

    $this->actingAs($support)
        ->post(route('campaigns.store'), [
            'organization_id' => $org->id,
            'agent_id' => $agent2->id,
            'name' => 'Q4 Outreach',
            'contacts_file' => $file,
        ])
        ->assertSessionHasNoErrors()
        ->assertRedirect();

    $campaign = Campaign::where('name', 'Q4 Outreach')->firstOrFail();
    expect($campaign->total_contacts)->toBe(2)
        ->and($campaign->contacts()->pluck('phone_e164')->all())->toBe(['+14155550102', '+14155550103']);
});

test('campaign pause halts dialing, resume continues, and stop cancels pending contacts', function () {
    Queue::fake();

    $superAdmin = User::where('email', 'superadmin@callforce.test')->firstOrFail();
    $org = Organization::factory()->create(['concurrency_limit' => 2]);
    $agent = Agent::factory()->for($org)->create();

    $campaign = Campaign::factory()->for($org)->for($agent)->create([
        'status' => CampaignStatus::Draft,
        'total_contacts' => 4,
    ]);

    $contacts = CampaignContact::factory()->count(4)->for($campaign)->create([
        'status' => ContactStatus::Pending,
    ]);

    $this->actingAs($superAdmin);

    // Start
    $this->post(route('campaigns.start', $campaign))->assertRedirect();
    expect($campaign->fresh()->status)->toBe(CampaignStatus::Running);
    Queue::assertPushed(DialCampaignJob::class);

    // Pause halts dialing
    $this->post(route('campaigns.pause', $campaign))->assertRedirect();
    expect($campaign->fresh()->status)->toBe(CampaignStatus::Paused);

    $fakeDialer = new class extends FakeDialer
    {
        public function dial(CampaignContact $contact): array
        {
            return [
                'outcome' => 'answered',
                'duration_seconds' => 60,
                'cost_cents' => 120,
                'revenue_cents' => 300,
            ];
        }
    };

    // Running job while paused must not dial anything
    (new DialCampaignJob($campaign->id))->handle($fakeDialer, app(WalletService::class));
    expect($campaign->contacts()->where('status', ContactStatus::Pending)->count())->toBe(4);

    // Resume and run one job batch (concurrency_limit = 2 -> dials 2 contacts)
    $this->post(route('campaigns.resume', $campaign))->assertRedirect();
    expect($campaign->fresh()->status)->toBe(CampaignStatus::Running);

    (new DialCampaignJob($campaign->id))->handle($fakeDialer, app(WalletService::class));
    expect($campaign->contacts()->where('status', ContactStatus::Ended)->count())->toBe(2)
        ->and($campaign->contacts()->where('status', ContactStatus::Pending)->count())->toBe(2);

    // Stop cancels remaining pending contacts
    $this->post(route('campaigns.stop', $campaign))->assertRedirect();
    expect($campaign->fresh()->status)->toBe(CampaignStatus::Stopped)
        ->and($campaign->contacts()->where('status', ContactStatus::Cancelled)->count())->toBe(2)
        ->and($campaign->contacts()->where('status', ContactStatus::Pending)->count())->toBe(0);
});

test('an agent cannot have two active campaigns simultaneously', function () {
    Queue::fake();

    $support = User::where('email', 'support@callforce.test')->firstOrFail();
    $org = Organization::factory()->create();
    $agent = Agent::factory()->for($org)->create();

    $first = Campaign::factory()->for($org)->for($agent)->create([
        'status' => CampaignStatus::Running,
    ]);
    $second = Campaign::factory()->for($org)->for($agent)->create([
        'status' => CampaignStatus::Draft,
    ]);
    CampaignContact::factory()->for($second)->create();

    $this->actingAs($support)
        ->post(route('campaigns.start', $second))
        ->assertSessionHasErrors('campaign');

    expect($first->fresh()->status)->toBe(CampaignStatus::Running)
        ->and($second->fresh()->status)->toBe(CampaignStatus::Draft);
});

test('finance role receives 403 on campaign routes and support can poll status and export report', function () {
    $finance = User::where('email', 'finance@callforce.test')->firstOrFail();
    $support = User::where('email', 'support@callforce.test')->firstOrFail();
    $org = Organization::factory()->create();
    $agent = Agent::factory()->for($org)->create();
    $campaign = Campaign::factory()->for($org)->for($agent)->create();
    CampaignContact::factory()->for($campaign)->create();

    $this->actingAs($finance);
    $this->get(route('campaigns.index'))->assertForbidden();
    $this->get(route('campaigns.show', $campaign))->assertForbidden();

    $this->actingAs($support);
    $this->get(route('campaigns.status', $campaign))
        ->assertOk()
        ->assertJsonStructure(['status', 'total_contacts', 'counts']);

    $csv = $this->get(route('campaigns.export', $campaign));
    $csv->assertOk();
    expect($csv->headers->get('content-type'))->toContain('text/csv');
});
