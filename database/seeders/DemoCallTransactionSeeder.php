<?php

declare(strict_types=1);

namespace Database\Seeders;

use App\Models\Agent;
use App\Models\CallTransaction;
use Illuminate\Database\Seeder;

class DemoCallTransactionSeeder extends Seeder
{
    public function run(): void
    {
        if (CallTransaction::query()->count() >= 20000) {
            return;
        }

        $agentsByOrg = Agent::query()
            ->select(['id', 'organization_id'])
            ->get()
            ->groupBy('organization_id');

        if ($agentsByOrg->isEmpty()) {
            return;
        }

        $orgIds = $agentsByOrg->keys()->values()->all();
        // Make roughly 20% of organizations deliberately loss-making.
        $lossOrgIds = array_flip(array_slice($orgIds, 0, max(1, (int) floor(count($orgIds) * 0.2))));

        $total = 20000 - CallTransaction::query()->count();
        $chunkSize = 1000;
        $now = now();
        $batch = [];

        for ($i = 0; $i < $total; $i++) {
            $orgId = $orgIds[array_rand($orgIds)];
            $orgAgents = $agentsByOrg[$orgId];
            $agent = $orgAgents->random();

            $duration = random_int(15, 420);
            if (isset($lossOrgIds[$orgId])) {
                $cost = $duration * random_int(4, 6);
                $revenue = $duration * random_int(2, 3);
            } else {
                $cost = $duration * 2;
                $revenue = $duration * random_int(4, 7);
            }

            $calledAt = $now->copy()
                ->subDays(random_int(0, 360))
                ->subMinutes(random_int(0, 1440));

            $batch[] = [
                'organization_id' => $orgId,
                'agent_id' => $agent->id,
                'campaign_id' => null,
                'duration_seconds' => $duration,
                'cost_cents' => $cost,
                'revenue_cents' => $revenue,
                'called_at' => $calledAt,
                'created_at' => $now,
                'updated_at' => $now,
            ];

            if (count($batch) >= $chunkSize) {
                CallTransaction::query()->insert($batch);
                $batch = [];
            }
        }

        if ($batch !== []) {
            CallTransaction::query()->insert($batch);
        }
    }
}
