<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Http\Resources\CallTransactionResource;
use App\Http\Resources\OrgFinanceTotalResource;
use App\Models\Agent;
use App\Models\Organization;
use App\Services\FinanceReportService;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class FinanceController extends Controller
{
    public function __construct(
        protected FinanceReportService $financeService,
    ) {}

    public function index(Request $request): Response
    {
        $filters = $request->only([
            'organization_id',
            'agent_id',
            'date_from',
            'date_to',
            'profit_filter',
            'tab',
        ]);

        $ledger = $this->financeService->ledger($filters);
        $orgTotals = $this->financeService->orgTotals($filters);

        return Inertia::render('finance/index', [
            'ledger' => CallTransactionResource::collection($ledger),
            'orgTotals' => OrgFinanceTotalResource::collection($orgTotals),
            'filters' => $filters,
            'organizations' => Organization::query()->orderBy('name')->limit(200)->get(['id', 'name']),
            'agents' => Agent::query()->orderBy('name')->limit(200)->get(['id', 'name']),
        ]);
    }

    public function export(Request $request): StreamedResponse
    {
        $filters = $request->only([
            'organization_id',
            'agent_id',
            'date_from',
            'date_to',
            'profit_filter',
            'tab',
        ]);

        if (($filters['tab'] ?? 'ledger') === 'totals') {
            return $this->financeService->streamOrgTotalsCsv($filters);
        }

        return $this->financeService->streamLedgerCsv($filters);
    }
}
