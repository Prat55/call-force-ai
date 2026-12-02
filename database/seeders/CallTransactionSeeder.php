<?php

declare(strict_types=1);

namespace Database\Seeders;

use App\Models\Agent;
use App\Models\CallTransaction;
use App\Models\Wallet;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class CallTransactionSeeder extends Seeder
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
        // Make ~20% of organizations deliberately loss-making so the loss filter has data.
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
                DB::table('call_transactions')->insert($batch);
                $batch = [];
            }
        }

        if ($batch !== []) {
            DB::table('call_transactions')->insert($batch);
        }

        $this->syncCallDebitsToWallets();
    }

    protected function syncCallDebitsToWallets(): void
    {
        $wallets = Wallet::query()->get()->keyBy('organization_id');
        if ($wallets->isEmpty()) {
            return;
        }

        /** @var array<int, int> $balances */
        $balances = [];
        foreach ($wallets as $orgId => $wallet) {
            $balances[$orgId] = $wallet->balance_credits;
        }

        $now = now();

        DB::table('call_transactions')
            ->select(['id', 'organization_id', 'duration_seconds', 'called_at'])
            ->orderBy('id')
            ->chunkById(1000, function ($calls) use ($wallets, &$balances, $now): void {
                $ledgerBatch = [];

                foreach ($calls as $call) {
                    $wallet = $wallets->get($call->organization_id);
                    if ($wallet === null) {
                        continue;
                    }

                    $debit = max(1, (int) ceil($call->duration_seconds / 60));
                    $balances[$call->organization_id] -= $debit;

                    $ledgerBatch[] = [
                        'wallet_id' => $wallet->id,
                        'type' => 'call_debit',
                        'credits' => -$debit,
                        'balance_after' => $balances[$call->organization_id],
                        'reference_type' => CallTransaction::class,
                        'reference_id' => $call->id,
                        'created_at' => $call->called_at,
                        'updated_at' => $now,
                    ];
                }

                if ($ledgerBatch !== []) {
                    DB::table('wallet_transactions')->insertOrIgnore($ledgerBatch);
                }
            });

        foreach ($wallets as $orgId => $wallet) {
            $wallet->update(['balance_credits' => $balances[$orgId]]);
        }
    }
}
