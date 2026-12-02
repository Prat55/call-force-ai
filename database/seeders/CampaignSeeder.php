<?php

declare(strict_types=1);

namespace Database\Seeders;

use App\Enums\CampaignStatus;
use App\Enums\ContactStatus;
use App\Models\Agent;
use App\Models\Campaign;
use App\Models\CampaignContact;
use Illuminate\Database\Seeder;

class CampaignSeeder extends Seeder
{
    public function run(): void
    {
        if (Campaign::query()->count() >= 4) {
            return;
        }

        $agents = Agent::query()->limit(4)->get();
        if ($agents->count() < 4) {
            return;
        }

        $configs = [
            [
                'name' => 'Q3 Customer Renewal',
                'status' => CampaignStatus::Completed,
                'statuses' => [ContactStatus::Ended, ContactStatus::Ended, ContactStatus::Declined, ContactStatus::Unanswered, ContactStatus::Failed],
            ],
            [
                'name' => 'Q4 Outbound Sales',
                'status' => CampaignStatus::Running,
                'statuses' => [ContactStatus::Pending, ContactStatus::Pending, ContactStatus::Dialing, ContactStatus::Ended, ContactStatus::Unanswered],
            ],
            [
                'name' => 'Holiday Promo Follow-up',
                'status' => CampaignStatus::Paused,
                'statuses' => [ContactStatus::Pending, ContactStatus::Pending, ContactStatus::Ended, ContactStatus::Declined],
            ],
            [
                'name' => 'Legacy Survey',
                'status' => CampaignStatus::Stopped,
                'statuses' => [ContactStatus::Cancelled, ContactStatus::Cancelled, ContactStatus::Ended, ContactStatus::Failed],
            ],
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
                'total_contacts' => 25,
                'started_at' => $now->copy()->subDays(5 - $idx),
                'finished_at' => in_array($config['status'], [CampaignStatus::Completed, CampaignStatus::Stopped], true)
                    ? $now->copy()->subDays(4 - $idx)
                    : null,
            ]);

            $contacts = [];
            for ($c = 1; $c <= 25; $c++) {
                $status = $config['statuses'][$c % count($config['statuses'])];
                $attempts = in_array($status, [ContactStatus::Pending, ContactStatus::Cancelled], true) ? 0 : 1;
                $duration = $status === ContactStatus::Ended ? random_int(30, 240) : 0;

                $contacts[] = [
                    'campaign_id' => $campaign->id,
                    'phone_e164' => '+1415555'.str_pad((string) ($idx * 100 + $c), 4, '0', STR_PAD_LEFT),
                    'name' => fake()->name(),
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
