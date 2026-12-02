<?php

declare(strict_types=1);

namespace Database\Seeders;

use App\Enums\CampaignStatus;
use App\Enums\ContactStatus;
use App\Models\Agent;
use App\Models\Campaign;
use App\Models\CampaignContact;
use App\Models\GatewaySetting;
use Illuminate\Database\Seeder;

class DemoCampaignAndGatewaySeeder extends Seeder
{
    public function run(): void
    {
        GatewaySetting::query()->firstOrCreate(
            ['provider' => 'stripe'],
            [
                'secret_key' => 'sk_test_placeholder_4242',
                'webhook_secret' => 'whsec_placeholder_4242',
                'mode' => 'test',
            ],
        );

        if (Campaign::query()->count() >= 4) {
            return;
        }

        $agents = Agent::query()->with('organization')->limit(4)->get();
        if ($agents->count() < 4) {
            return;
        }

        $configs = [
            ['name' => 'Q3 Customer Renewal', 'status' => CampaignStatus::Completed, 'contact_status' => ContactStatus::Ended],
            ['name' => 'Q4 Outbound Sales', 'status' => CampaignStatus::Running, 'contact_status' => ContactStatus::Pending],
            ['name' => 'Holiday Promo Follow-up', 'status' => CampaignStatus::Paused, 'contact_status' => ContactStatus::Pending],
            ['name' => 'Legacy Survey', 'status' => CampaignStatus::Stopped, 'contact_status' => ContactStatus::Cancelled],
        ];

        $now = now();

        foreach ($configs as $idx => $config) {
            $agent = $agents[$idx];

            $campaign = Campaign::query()->create([
                'organization_id' => $agent->organization_id,
                'agent_id' => $agent->id,
                'from_number' => $agent->phone_number,
                'name' => $config['name'],
                'status' => $config['status'],
                'total_contacts' => 20,
                'started_at' => $now->copy()->subDays(5 - $idx),
                'finished_at' => in_array($config['status'], [CampaignStatus::Completed, CampaignStatus::Stopped], true)
                    ? $now->copy()->subDays(4 - $idx)
                    : null,
            ]);

            $contacts = [];
            for ($c = 1; $c <= 20; $c++) {
                $status = $config['contact_status'];
                $attempts = $status === ContactStatus::Pending ? 0 : 1;
                $duration = $status === ContactStatus::Ended ? random_int(30, 240) : 0;

                $contacts[] = [
                    'campaign_id' => $campaign->id,
                    'phone_e164' => '+1415555'.str_pad((string) ($idx * 100 + $c), 4, '0', STR_PAD_LEFT),
                    'name' => "Contact {$c}",
                    'context' => 'Demo seeded contact',
                    'custom_fields' => null,
                    'status' => $status->value,
                    'attempts' => $attempts,
                    'duration_seconds' => $duration,
                    'last_attempt_at' => $attempts > 0 ? $now->copy()->subHours($c) : null,
                    'created_at' => $now,
                    'updated_at' => $now,
                ];
            }

            CampaignContact::query()->insert($contacts);
        }
    }
}
