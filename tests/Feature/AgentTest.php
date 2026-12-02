<?php

declare(strict_types=1);

use App\Enums\AgentCallType;
use App\Enums\AgentDirection;
use App\Enums\AgentStatus;
use App\Models\Agent;
use App\Models\Organization;
use App\Models\User;
use Database\Seeders\RolesAndPermissionsSeeder;
use Database\Seeders\UserSeeder;

beforeEach(function () {
    $this->seed([RolesAndPermissionsSeeder::class, UserSeeder::class]);
});

test('super admin and support can create, update, filter, and delete agents', function (string $email) {
    $user = User::where('email', $email)->firstOrFail();
    $org = Organization::factory()->create();

    $this->actingAs($user);

    $this->post(route('agents.store'), [
        'organization_id' => $org->id,
        'name' => 'Reception AI',
        'phone_number' => '+14155550123',
        'voice' => 'nova',
        'languages' => ['en-US', 'es-ES'],
        'direction' => 'inbound',
        'call_type' => 'sip',
        'status' => 'active',
        'transfer_enabled' => true,
        'transfer_number' => '+14155550199',
        'transfer_conditions' => 'Transfer to billing on request.',
    ])->assertRedirect();

    $agent = Agent::where('phone_number', '+14155550123')->firstOrFail();

    $this->get(route('agents.index'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->component('agents/index')
            ->has('agents.data', 1)
        );

    $this->put(route('agents.update', $agent), [
        'organization_id' => $org->id,
        'name' => 'Reception AI v2',
        'phone_number' => '+14155550123',
        'voice' => 'alloy',
        'languages' => ['en-US'],
        'direction' => 'outbound',
        'call_type' => 'web',
        'status' => 'inactive',
        'transfer_enabled' => false,
    ])->assertRedirect();

    expect($agent->fresh()->name)->toBe('Reception AI v2')
        ->and($agent->fresh()->status)->toBe(AgentStatus::Inactive)
        ->and($agent->fresh()->transfer_number)->toBeNull();

    $this->delete(route('agents.destroy', $agent))->assertRedirect();
    expect($agent->fresh()->deleted_at)->not->toBeNull();
})->with([
    'superadmin@callforce.test',
    'support@callforce.test',
]);

test('finance role receives 403 on all agent routes', function () {
    $finance = User::where('email', 'finance@callforce.test')->firstOrFail();
    $org = Organization::factory()->create();
    $agent = Agent::factory()->for($org)->create();

    $this->actingAs($finance);

    $this->get(route('agents.index'))->assertForbidden();
    $this->post(route('agents.store'), [
        'organization_id' => $org->id,
        'name' => 'Blocked',
        'phone_number' => '+14155550999',
        'voice' => 'alloy',
        'languages' => ['en-US'],
        'direction' => 'outbound',
        'call_type' => 'sip',
        'status' => 'active',
    ])->assertForbidden();
    $this->put(route('agents.update', $agent), [
        'organization_id' => $org->id,
        'name' => 'Blocked',
        'phone_number' => $agent->phone_number,
        'voice' => 'alloy',
        'languages' => ['en-US'],
        'direction' => 'outbound',
        'call_type' => 'sip',
        'status' => 'active',
    ])->assertForbidden();
    $this->delete(route('agents.destroy', $agent))->assertForbidden();
});

test('agents index filters by organization, status, direction, and call type', function () {
    $superAdmin = User::where('email', 'superadmin@callforce.test')->firstOrFail();
    $orgA = Organization::factory()->create();
    $orgB = Organization::factory()->create();

    Agent::factory()->for($orgA)->create([
        'name' => 'Match Agent',
        'status' => AgentStatus::Active,
        'direction' => AgentDirection::Outbound,
        'call_type' => AgentCallType::Sip,
    ]);
    Agent::factory()->for($orgB)->create([
        'name' => 'Other Agent',
        'status' => AgentStatus::Inactive,
        'direction' => AgentDirection::Inbound,
        'call_type' => AgentCallType::Web,
    ]);

    $this->actingAs($superAdmin)
        ->get(route('agents.index', [
            'organization_id' => $orgA->id,
            'status' => 'active',
            'direction' => 'outbound',
            'call_type' => 'sip',
        ]))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->has('agents.data', 1)
            ->where('agents.data.0.name', 'Match Agent')
        );
});
