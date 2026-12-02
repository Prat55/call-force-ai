<?php

declare(strict_types=1);

namespace App\Services;

use App\Models\CallTransaction;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Pagination\LengthAwarePaginator;
use Symfony\Component\HttpFoundation\StreamedResponse;

class FinanceReportService
{
    /**
     * @param  array<string, mixed>  $filters
     * @return Builder<CallTransaction>
     */
    public function ledgerQuery(array $filters): Builder
    {
        $query = CallTransaction::query()
            ->with(['organization:id,name', 'agent:id,name'])
            ->orderByDesc('called_at')
            ->orderByDesc('id');

        if (! empty($filters['organization_id'])) {
            $query->where('organization_id', (int) $filters['organization_id']);
        }

        if (! empty($filters['agent_id'])) {
            $query->where('agent_id', (int) $filters['agent_id']);
        }

        if (! empty($filters['date_from']) && is_string($filters['date_from'])) {
            $query->whereDate('called_at', '>=', $filters['date_from']);
        }

        if (! empty($filters['date_to']) && is_string($filters['date_to'])) {
            $query->whereDate('called_at', '<=', $filters['date_to']);
        }

        if (($filters['profit_filter'] ?? '') === 'profit') {
            $query->whereRaw('revenue_cents > cost_cents');
        } elseif (($filters['profit_filter'] ?? '') === 'loss') {
            $query->whereRaw('revenue_cents < cost_cents');
        }

        return $query;
    }

    /**
     * @param  array<string, mixed>  $filters
     * @return LengthAwarePaginator<int, CallTransaction>
     */
    public function ledger(array $filters, int $perPage = 25): LengthAwarePaginator
    {
        return $this->ledgerQuery($filters)
            ->paginate($perPage)
            ->withQueryString();
    }

    /**
     * @param  array<string, mixed>  $filters
     * @return Builder<CallTransaction>
     */
    public function orgTotalsQuery(array $filters): Builder
    {
        $query = CallTransaction::query()
            ->join('organizations', 'organizations.id', '=', 'call_transactions.organization_id')
            ->selectRaw('call_transactions.organization_id, organizations.name AS organization_name')
            ->selectRaw('COUNT(*) AS calls_count')
            ->selectRaw('COALESCE(SUM(call_transactions.duration_seconds), 0) AS total_duration_seconds')
            ->selectRaw('COALESCE(SUM(call_transactions.revenue_cents), 0) AS revenue_cents')
            ->selectRaw('COALESCE(SUM(call_transactions.cost_cents), 0) AS cost_cents')
            ->selectRaw('COALESCE(SUM(call_transactions.revenue_cents - call_transactions.cost_cents), 0) AS profit_cents')
            ->groupBy('call_transactions.organization_id', 'organizations.name')
            ->orderByDesc('profit_cents');

        if (! empty($filters['organization_id'])) {
            $query->where('call_transactions.organization_id', (int) $filters['organization_id']);
        }

        if (! empty($filters['date_from']) && is_string($filters['date_from'])) {
            $query->whereDate('call_transactions.called_at', '>=', $filters['date_from']);
        }

        if (! empty($filters['date_to']) && is_string($filters['date_to'])) {
            $query->whereDate('call_transactions.called_at', '<=', $filters['date_to']);
        }

        if (($filters['profit_filter'] ?? '') === 'profit') {
            $query->havingRaw('SUM(call_transactions.revenue_cents - call_transactions.cost_cents) > 0');
        } elseif (($filters['profit_filter'] ?? '') === 'loss') {
            $query->havingRaw('SUM(call_transactions.revenue_cents - call_transactions.cost_cents) < 0');
        }

        return $query;
    }

    /**
     * @param  array<string, mixed>  $filters
     * @return LengthAwarePaginator<int, array{organization_id: int, organization_name: string, calls_count: int, total_duration_seconds: int, revenue_cents: int, cost_cents: int, profit_cents: int, margin_percent: float}>
     */
    public function orgTotals(array $filters, int $perPage = 25): LengthAwarePaginator
    {
        /** @var LengthAwarePaginator<int, CallTransaction> $paginator */
        $paginator = $this->orgTotalsQuery($filters)
            ->paginate($perPage, ['*'], 'totals_page')
            ->withQueryString();

        return $paginator->through(function (CallTransaction $row): array {
            $revenue = (int) $row->getAttribute('revenue_cents');
            $cost = (int) $row->getAttribute('cost_cents');
            $profit = (int) $row->getAttribute('profit_cents');

            return [
                'organization_id' => (int) $row->getAttribute('organization_id'),
                'organization_name' => (string) $row->getAttribute('organization_name'),
                'calls_count' => (int) $row->getAttribute('calls_count'),
                'total_duration_seconds' => (int) $row->getAttribute('total_duration_seconds'),
                'revenue_cents' => $revenue,
                'cost_cents' => $cost,
                'profit_cents' => $profit,
                'margin_percent' => $revenue > 0 ? round(($profit / $revenue) * 100, 2) : 0.0,
            ];
        });
    }

    /**
     * @param  array<string, mixed>  $filters
     */
    public function streamLedgerCsv(array $filters): StreamedResponse
    {
        $filename = 'finance-ledger-'.now()->format('Y-m-d-His').'.csv';

        return response()->streamDownload(function () use ($filters): void {
            $handle = fopen('php://output', 'w');
            if ($handle === false) {
                return;
            }

            fputcsv($handle, [
                'ID',
                'Organization',
                'Agent',
                'Duration (s)',
                'Cost (cents)',
                'Revenue (cents)',
                'Profit (cents)',
                'Called At',
            ]);

            $this->ledgerQuery($filters)->chunkById(500, function ($rows) use ($handle): void {
                foreach ($rows as $row) {
                    fputcsv($handle, [
                        $row->id,
                        $row->organization->name ?? '',
                        $row->agent->name ?? '',
                        $row->duration_seconds,
                        $row->cost_cents,
                        $row->revenue_cents,
                        $row->profitCents(),
                        $row->called_at->toIso8601String(),
                    ]);
                }
            });

            fclose($handle);
        }, $filename, [
            'Content-Type' => 'text/csv; charset=UTF-8',
        ]);
    }

    /**
     * @param  array<string, mixed>  $filters
     */
    public function streamOrgTotalsCsv(array $filters): StreamedResponse
    {
        $filename = 'finance-org-totals-'.now()->format('Y-m-d-His').'.csv';

        return response()->streamDownload(function () use ($filters): void {
            $handle = fopen('php://output', 'w');
            if ($handle === false) {
                return;
            }

            fputcsv($handle, [
                'Organization ID',
                'Organization',
                'Calls',
                'Total Duration (s)',
                'Revenue (cents)',
                'Cost (cents)',
                'Profit (cents)',
                'Margin %',
            ]);

            foreach ($this->orgTotalsQuery($filters)->cursor() as $row) {
                $revenue = (int) $row->getAttribute('revenue_cents');
                $cost = (int) $row->getAttribute('cost_cents');
                $profit = (int) $row->getAttribute('profit_cents');
                $margin = $revenue > 0 ? round(($profit / $revenue) * 100, 2) : 0.0;

                fputcsv($handle, [
                    (int) $row->getAttribute('organization_id'),
                    (string) $row->getAttribute('organization_name'),
                    (int) $row->getAttribute('calls_count'),
                    (int) $row->getAttribute('total_duration_seconds'),
                    $revenue,
                    $cost,
                    $profit,
                    $margin,
                ]);
            }

            fclose($handle);
        }, $filename, [
            'Content-Type' => 'text/csv; charset=UTF-8',
        ]);
    }
}
