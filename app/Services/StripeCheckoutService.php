<?php

declare(strict_types=1);

namespace App\Services;

use App\Enums\PaymentStatus;
use App\Models\GatewaySetting;
use App\Models\Organization;
use App\Models\Package;
use App\Models\Payment;
use RuntimeException;
use Stripe\StripeClient;

class StripeCheckoutService
{
    /**
     * @return array{payment: Payment, url: string}
     */
    public function createCheckoutSession(
        Organization $organization,
        Package $package,
        string $successUrl,
        string $cancelUrl,
    ): array {
        $session = $this->createStripeSession($organization, $package, $successUrl, $cancelUrl);

        $payment = Payment::query()->create([
            'organization_id' => $organization->id,
            'package_id' => $package->id,
            'stripe_session_id' => $session['id'],
            'amount_cents' => $package->price_cents,
            'credits' => $package->credits,
            'status' => PaymentStatus::Pending,
        ]);

        return [
            'payment' => $payment,
            'url' => $session['url'],
        ];
    }

    /**
     * @return array{id: string, url: string}
     */
    protected function createStripeSession(
        Organization $organization,
        Package $package,
        string $successUrl,
        string $cancelUrl,
    ): array {
        $secretKey = GatewaySetting::query()->where('provider', 'stripe')->first()->secret_key
            ?? config('services.stripe.secret');

        if (! is_string($secretKey) || $secretKey === '') {
            throw new RuntimeException('Stripe secret key is not configured.');
        }

        $client = new StripeClient($secretKey);
        $session = $client->checkout->sessions->create([
            'mode' => 'payment',
            'success_url' => $successUrl.'?session_id={CHECKOUT_SESSION_ID}',
            'cancel_url' => $cancelUrl,
            'client_reference_id' => (string) $organization->id,
            'metadata' => [
                'organization_id' => (string) $organization->id,
                'package_id' => (string) $package->id,
            ],
            'line_items' => [
                [
                    'quantity' => 1,
                    'price_data' => [
                        'currency' => 'usd',
                        'unit_amount' => $package->price_cents,
                        'product_data' => [
                            'name' => "{$package->name} ({$package->credits} credits)",
                        ],
                    ],
                ],
            ],
        ]);

        return [
            'id' => $session->id,
            'url' => (string) $session->url,
        ];
    }
}
