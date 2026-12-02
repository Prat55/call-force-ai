<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Enums\PackageStatus;
use App\Http\Requests\Payment\CheckoutRequest;
use App\Http\Requests\Payment\UpdateGatewaySettingRequest;
use App\Http\Resources\PaymentResource;
use App\Models\GatewaySetting;
use App\Models\Organization;
use App\Models\Package;
use App\Models\Payment;
use App\Services\StripeCheckoutService;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\Response as SymfonyResponse;

class PaymentController extends Controller
{
    public function __construct(
        protected StripeCheckoutService $checkoutService,
    ) {}

    public function index(Request $request): Response
    {
        $filters = $request->only(['search', 'status', 'organization_id']);

        $query = Payment::query()
            ->with(['organization:id,name', 'package:id,name'])
            ->latest('id');

        if (! empty($filters['search']) && is_string($filters['search'])) {
            $search = trim($filters['search']);
            $query->where(function (Builder $q) use ($search): void {
                $q->where('stripe_session_id', 'like', "%{$search}%")
                    ->orWhereHas('organization', fn (Builder $orgQ) => $orgQ->where('name', 'like', "%{$search}%"));
            });
        }

        if (! empty($filters['status']) && is_string($filters['status'])) {
            $query->where('status', $filters['status']);
        }

        if (! empty($filters['organization_id'])) {
            $query->where('organization_id', (int) $filters['organization_id']);
        }

        $payments = $query->paginate(25)->withQueryString();

        $gateway = GatewaySetting::query()->where('provider', 'stripe')->first();

        return Inertia::render('payments/index', [
            'payments' => PaymentResource::collection($payments),
            'filters' => $filters,
            'organizations' => Organization::query()->orderBy('name')->limit(200)->get(['id', 'name']),
            'packages' => Package::query()->where('status', PackageStatus::Active)->orderBy('price_cents')->limit(100)->get(['id', 'name', 'price_cents', 'credits']),
            'gateway' => [
                'provider' => 'stripe',
                'mode' => $gateway->mode ?? 'test',
                'masked_secret_key' => $gateway?->maskedSecretKey(),
                'masked_webhook_secret' => $gateway?->maskedWebhookSecret(),
            ],
        ]);
    }

    public function checkout(CheckoutRequest $request): SymfonyResponse
    {
        /** @var array{organization_id: int, package_id: int} $validated */
        $validated = $request->validated();

        $organization = Organization::query()->findOrFail($validated['organization_id']);
        $package = Package::query()->findOrFail($validated['package_id']);

        $result = $this->checkoutService->createCheckoutSession(
            $organization,
            $package,
            route('payments.success'),
            route('payments.cancel'),
        );

        return Inertia::location($result['url']);
    }

    public function success(Request $request): Response
    {
        return Inertia::render('payments/success', [
            'sessionId' => $request->query('session_id'),
        ]);
    }

    public function cancel(): Response
    {
        return Inertia::render('payments/cancel');
    }

    public function updateGateway(UpdateGatewaySettingRequest $request): RedirectResponse
    {
        /** @var array{secret_key?: string|null, webhook_secret?: string|null, mode: string} $validated */
        $validated = $request->validated();

        $gateway = GatewaySetting::query()->firstOrNew(['provider' => 'stripe']);
        $gateway->mode = $validated['mode'];

        if (! empty($validated['secret_key'])) {
            $gateway->secret_key = $validated['secret_key'];
        }

        if (! empty($validated['webhook_secret'])) {
            $gateway->webhook_secret = $validated['webhook_secret'];
        }

        $gateway->save();

        return back()->with('success', 'Gateway settings updated.');
    }
}
