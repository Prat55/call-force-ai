<?php

declare(strict_types=1);

namespace App\Services;

use App\Models\Organization;
use App\Models\Wallet;
use App\Models\WalletTransaction;
use Illuminate\Support\Facades\DB;
use InvalidArgumentException;

class WalletService
{
    public function credit(
        Organization $organization,
        int $credits,
        string $referenceType,
        int $referenceId,
        string $type = 'purchase',
    ): WalletTransaction {
        if ($credits <= 0) {
            throw new InvalidArgumentException('Credit amount must be positive.');
        }

        return DB::transaction(function () use ($organization, $credits, $referenceType, $referenceId, $type): WalletTransaction {
            $wallet = $this->lockOrCreateWallet($organization);
            $newBalance = $wallet->balance_credits + $credits;

            $wallet->update(['balance_credits' => $newBalance]);

            return $wallet->transactions()->create([
                'type' => $type,
                'credits' => $credits,
                'balance_after' => $newBalance,
                'reference_type' => $referenceType,
                'reference_id' => $referenceId,
            ]);
        });
    }

    public function debit(
        Organization $organization,
        int $credits,
        string $referenceType,
        int $referenceId,
        string $type = 'call_debit',
    ): WalletTransaction {
        if ($credits <= 0) {
            throw new InvalidArgumentException('Debit amount must be positive.');
        }

        return DB::transaction(function () use ($organization, $credits, $referenceType, $referenceId, $type): WalletTransaction {
            $wallet = $this->lockOrCreateWallet($organization);
            $newBalance = $wallet->balance_credits - $credits;

            $wallet->update(['balance_credits' => $newBalance]);

            return $wallet->transactions()->create([
                'type' => $type,
                'credits' => -$credits,
                'balance_after' => $newBalance,
                'reference_type' => $referenceType,
                'reference_id' => $referenceId,
            ]);
        });
    }

    protected function lockOrCreateWallet(Organization $organization): Wallet
    {
        $wallet = Wallet::query()
            ->where('organization_id', $organization->id)
            ->lockForUpdate()
            ->first();

        if ($wallet !== null) {
            return $wallet;
        }

        return Wallet::query()->create([
            'organization_id' => $organization->id,
            'balance_credits' => 0,
        ]);
    }
}
