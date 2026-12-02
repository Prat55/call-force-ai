<?php

declare(strict_types=1);

namespace App\Services;

use App\Enums\PaymentStatus;
use App\Models\GatewaySetting;
use App\Models\Payment;
use App\Models\StripeEvent;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Support\Facades\DB;
use RuntimeException;
use Stripe\Webhook;

class StripeWebhookHandler
{
    public function __construct(
        protected WalletService $walletService,
    ) {}

    public function handle(string $payload, string $signature): void
    {
        $webhookSecret = GatewaySetting::query()->where('provider', 'stripe')->first()->webhook_secret
            ?? config('services.stripe.webhook_secret');

        if (! is_string($webhookSecret) || $webhookSecret === '') {
            throw new RuntimeException('Stripe webhook secret is not configured.');
        }

        $event = Webhook::constructEvent($payload, $signature, $webhookSecret);

        DB::transaction(function () use ($event): void {
            // Layer 1: Unique event ID prevents duplicate processing across retries.
            try {
                StripeEvent::query()->create([
                    'stripe_event_id' => $event->id,
                    'type' => $event->type,
                    'processed_at' => now(),
                ]);
            } catch (UniqueConstraintViolationException) {
                return;
            }

            $sessionId = $event->data->object->id ?? null;
            if (! is_string($sessionId) || $sessionId === '') {
                return;
            }

            // Layer 2: Lock payment row and verify status before crediting.
            $payment = Payment::query()
                ->with('organization')
                ->where('stripe_session_id', $sessionId)
                ->lockForUpdate()
                ->first();

            if ($payment === null) {
                return;
            }

            if ($event->type === 'checkout.session.completed') {
                if ($payment->status === PaymentStatus::Paid) {
                    return;
                }

                $paymentIntentId = $event->data->object->payment_intent ?? null;

                $payment->update([
                    'status' => PaymentStatus::Paid,
                    'paid_at' => now(),
                    'stripe_payment_intent_id' => is_string($paymentIntentId) ? $paymentIntentId : null,
                ]);

                // Layer 3: WalletService creates ledger entry protected by unique (reference_type, reference_id).
                $this->walletService->credit(
                    $payment->organization,
                    $payment->credits,
                    Payment::class,
                    $payment->id,
                    'purchase',
                );
            } elseif ($event->type === 'checkout.session.expired' && $payment->status === PaymentStatus::Pending) {
                $payment->update(['status' => PaymentStatus::Failed]);
            }
        });
    }
}
