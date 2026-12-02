<?php

declare(strict_types=1);

namespace Database\Seeders;

use App\Enums\PaymentStatus;
use App\Models\Organization;
use App\Models\Package;
use App\Models\Payment;
use App\Services\WalletService;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

class PaymentSeeder extends Seeder
{
    public function run(WalletService $walletService): void
    {
        if (Payment::query()->count() > 0) {
            return;
        }

        $organizations = Organization::query()->get();
        $packages = Package::query()->get();

        if ($organizations->isEmpty() || $packages->isEmpty()) {
            return;
        }

        foreach ($organizations as $index => $org) {
            $paidCount = random_int(1, 3);

            for ($i = 0; $i < $paidCount; $i++) {
                $package = $packages->random();
                $paidAt = now()->subDays(random_int(1, 330));

                $payment = Payment::query()->create([
                    'organization_id' => $org->id,
                    'package_id' => $package->id,
                    'stripe_session_id' => 'cs_test_'.Str::random(24),
                    'stripe_payment_intent_id' => 'pi_test_'.Str::random(24),
                    'amount_cents' => $package->price_cents,
                    'credits' => $package->credits,
                    'status' => PaymentStatus::Paid,
                    'paid_at' => $paidAt,
                ]);

                $walletService->credit(
                    $org,
                    $payment->credits,
                    Payment::class,
                    $payment->id,
                    'purchase',
                );
            }

            // Add a few pending and failed payments for variety.
            if ($index % 5 === 0) {
                $package = $packages->random();
                Payment::query()->create([
                    'organization_id' => $org->id,
                    'package_id' => $package->id,
                    'stripe_session_id' => 'cs_test_'.Str::random(24),
                    'stripe_payment_intent_id' => null,
                    'amount_cents' => $package->price_cents,
                    'credits' => $package->credits,
                    'status' => $index % 10 === 0 ? PaymentStatus::Failed : PaymentStatus::Pending,
                    'paid_at' => null,
                ]);
            }
        }
    }
}
