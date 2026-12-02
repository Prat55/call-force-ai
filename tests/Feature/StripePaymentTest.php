<?php

declare(strict_types=1);

use App\Enums\PaymentStatus;
use App\Models\GatewaySetting;
use App\Models\Organization;
use App\Models\Package;
use App\Models\Payment;
use App\Models\StripeEvent;
use App\Models\User;
use App\Models\WalletTransaction;
use App\Services\StripeCheckoutService;
use Database\Seeders\RolesAndPermissionsSeeder;
use Database\Seeders\UserSeeder;
use Illuminate\Support\Facades\DB;

beforeEach(function () {
    $this->seed([RolesAndPermissionsSeeder::class, UserSeeder::class]);
});

function signStripePayload(string $payload, string $secret): string
{
    $timestamp = time();
    $signature = hash_hmac('sha256', "{$timestamp}.{$payload}", $secret);

    return "t={$timestamp},v1={$signature}";
}

test('stripe webhook is idempotent when the same signed event is delivered twice', function () {
    $webhookSecret = 'whsec_test_secret_4242';
    GatewaySetting::query()->create([
        'provider' => 'stripe',
        'secret_key' => 'sk_test_512345678904242',
        'webhook_secret' => $webhookSecret,
        'mode' => 'test',
    ]);

    $org = Organization::factory()->create();
    $package = Package::factory()->create(['price_cents' => 4900, 'credits' => 2500]);
    $payment = Payment::factory()->for($org)->for($package)->create([
        'stripe_session_id' => 'cs_test_idempotent_123',
        'amount_cents' => 4900,
        'credits' => 2500,
        'status' => PaymentStatus::Pending,
        'paid_at' => null,
    ]);

    $payload = json_encode([
        'id' => 'evt_test_duplicate_001',
        'object' => 'event',
        'type' => 'checkout.session.completed',
        'data' => [
            'object' => [
                'id' => 'cs_test_idempotent_123',
                'payment_intent' => 'pi_test_999',
            ],
        ],
    ], JSON_THROW_ON_ERROR);

    $signature = signStripePayload($payload, $webhookSecret);
    $server = [
        'HTTP_STRIPE_SIGNATURE' => $signature,
        'CONTENT_TYPE' => 'application/json',
    ];

    // First delivery
    $this->call('POST', route('webhooks.stripe'), [], [], [], $server, $payload)
        ->assertOk();

    // Second delivery (duplicate webhook)
    $this->call('POST', route('webhooks.stripe'), [], [], [], $server, $payload)
        ->assertOk();

    expect($payment->fresh()->status)->toBe(PaymentStatus::Paid)
        ->and($payment->fresh()->stripe_payment_intent_id)->toBe('pi_test_999')
        ->and($org->wallet->fresh()->balance_credits)->toBe(2500)
        ->and(StripeEvent::where('stripe_event_id', 'evt_test_duplicate_001')->count())->toBe(1)
        ->and(WalletTransaction::where('wallet_id', $org->wallet->id)->count())->toBe(1);
});

test('stripe webhook rejects invalid signatures with 400', function () {
    GatewaySetting::query()->create([
        'provider' => 'stripe',
        'webhook_secret' => 'whsec_real_secret_4242',
        'mode' => 'test',
    ]);

    $payload = json_encode([
        'id' => 'evt_invalid_001',
        'type' => 'checkout.session.completed',
        'data' => ['object' => ['id' => 'cs_test_none']],
    ], JSON_THROW_ON_ERROR);

    $this->call('POST', route('webhooks.stripe'), [], [], [], [
        'HTTP_STRIPE_SIGNATURE' => 't=12345,v1=invalid_signature',
        'CONTENT_TYPE' => 'application/json',
    ], $payload)->assertStatus(400);

    expect(StripeEvent::count())->toBe(0);
});

test('gateway keys are stored encrypted and returned masked', function () {
    $superAdmin = User::where('email', 'superadmin@callforce.test')->firstOrFail();
    $this->actingAs($superAdmin);

    $this->put(route('payments.gateway.update'), [
        'mode' => 'test',
        'secret_key' => 'sk_test_51ExampleKey4242',
        'webhook_secret' => 'whsec_ExampleSecret9988',
    ])->assertRedirect();

    $rawRow = DB::table('gateway_settings')->where('provider', 'stripe')->first();
    expect($rawRow->secret_key)->not->toBe('sk_test_51ExampleKey4242');

    $this->get(route('payments.index'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->where('gateway.masked_secret_key', 'sk_test_••••••••4242')
            ->where('gateway.masked_webhook_secret', 'whsec_••••••••9988')
        );
});

test('finance can view payments but cannot manage gateway or initiate checkout, and support gets 403', function () {
    $finance = User::where('email', 'finance@callforce.test')->firstOrFail();
    $support = User::where('email', 'support@callforce.test')->firstOrFail();
    $org = Organization::factory()->create();
    $package = Package::factory()->create();

    $this->actingAs($finance);
    $this->get(route('payments.index'))->assertOk();
    $this->put(route('payments.gateway.update'), ['mode' => 'test'])->assertForbidden();
    $this->post(route('payments.checkout'), [
        'organization_id' => $org->id,
        'package_id' => $package->id,
    ])->assertForbidden();

    $this->actingAs($support);
    $this->get(route('payments.index'))->assertForbidden();
});

test('checkout creates pending payment and redirects to stripe session url', function () {
    $superAdmin = User::where('email', 'superadmin@callforce.test')->firstOrFail();
    $org = Organization::factory()->create();
    $package = Package::factory()->create(['price_cents' => 9900, 'credits' => 5000]);

    $this->app->bind(StripeCheckoutService::class, fn () => new class extends StripeCheckoutService
    {
        protected function createStripeSession(
            Organization $organization,
            Package $package,
            string $successUrl,
            string $cancelUrl,
        ): array {
            return [
                'id' => 'cs_test_mocked_session_001',
                'url' => 'https://checkout.stripe.test/pay/cs_test_mocked_session_001',
            ];
        }
    });

    $this->actingAs($superAdmin)
        ->post(route('payments.checkout'), [
            'organization_id' => $org->id,
            'package_id' => $package->id,
        ])
        ->assertRedirect('https://checkout.stripe.test/pay/cs_test_mocked_session_001');

    $payment = Payment::where('stripe_session_id', 'cs_test_mocked_session_001')->firstOrFail();
    expect($payment->status)->toBe(PaymentStatus::Pending)
        ->and($payment->amount_cents)->toBe(9900)
        ->and($payment->credits)->toBe(5000);
});
