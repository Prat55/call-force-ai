<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Http\Requests\Organization\BulkOrganizationRequest;
use App\Http\Requests\Organization\StoreOrganizationRequest;
use App\Http\Requests\Organization\UpdateOrganizationRequest;
use App\Http\Resources\AgentResource;
use App\Http\Resources\OrganizationResource;
use App\Http\Resources\WalletTransactionResource;
use App\Models\Organization;
use App\Services\OrganizationService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class OrganizationController extends Controller
{
    public function __construct(
        protected OrganizationService $organizationService,
    ) {}

    public function index(Request $request): Response
    {
        $filters = $request->only([
            'search',
            'status',
            'date_from',
            'date_to',
            'sms_enabled',
            'call_transfer_enabled',
            'caller_memory_enabled',
            'sort',
            'direction',
        ]);

        $organizations = $this->organizationService->list($filters);

        return Inertia::render('organizations/index', [
            'organizations' => OrganizationResource::collection($organizations),
            'filters' => $filters,
        ]);
    }

    public function store(StoreOrganizationRequest $request): RedirectResponse
    {
        $this->organizationService->create($request->validated());

        return back()->with('success', 'Organization created.');
    }

    public function show(Organization $organization): Response
    {
        $organization->load('wallet');

        $agents = $organization->agents()
            ->latest('id')
            ->paginate(10, ['*'], 'agents_page')
            ->withQueryString();

        $transactions = $organization->wallet
            ? $organization->wallet->transactions()->latest('id')->paginate(25)->withQueryString()
            : null;

        return Inertia::render('organizations/show', [
            'organization' => (new OrganizationResource($organization))->resolve(),
            'agents' => AgentResource::collection($agents),
            'transactions' => $transactions
                ? WalletTransactionResource::collection($transactions)
                : ['data' => [], 'links' => [], 'meta' => ['total' => 0]],
        ]);
    }

    public function update(UpdateOrganizationRequest $request, Organization $organization): RedirectResponse
    {
        $this->organizationService->update($organization, $request->validated());

        return back()->with('success', 'Organization updated.');
    }

    public function destroy(Organization $organization): RedirectResponse
    {
        $organization->delete();

        return redirect()->route('organizations.index')->with('success', 'Organization deleted.');
    }

    public function bulk(BulkOrganizationRequest $request): RedirectResponse
    {
        /** @var array{action: string, ids: list<int>} $validated */
        $validated = $request->validated();

        $affected = $this->organizationService->bulkAction($validated['action'], $validated['ids']);

        return back()->with('success', "Updated {$affected} organization(s).");
    }

    public function export(Request $request): StreamedResponse
    {
        $filters = $request->only([
            'search',
            'status',
            'date_from',
            'date_to',
            'sms_enabled',
            'call_transfer_enabled',
            'caller_memory_enabled',
            'sort',
            'direction',
        ]);

        return $this->organizationService->streamCsv($filters);
    }
}
