<?php

declare(strict_types=1);

namespace App\Services;

use App\Enums\AgentStatus;
use App\Enums\OrgStatus;
use App\Models\Agent;
use App\Models\CallTransaction;
use App\Models\Organization;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;

class DashboardService
{
    /**
     * @return array{
     *     stats: array{
     *         active_organizations: int,
     *         inactive_organizations: int,
     *         active_agents: int,
     *         calls_this_month: int,
     *         revenue_cents_this_month: int,
     *         cost_cents_this_month: int,
     *         profit_cents_this_month: int,
     *     },
     *     monthly_series: list<array{
     *         month: string,
     *         revenue_cents: int,
     *         cost_cents: int,
     *         profit_cents: int,
     *         revenue_dollars: float,
     *         cost_dollars: float,
     *     }>,
     * }
     */
    public function metrics(): array
    {
        if (app()->environment('testing')) {
            return $this->computeMetrics();
        }

        return Cache::remember('dashboard.metrics', 60, fn (): array => $this->computeMetrics());
    }

    /**
     * @return array{
     *     stats: array{
     *         active_organizations: int,
     *         inactive_organizations: int,
     *         active_agents: int,
     *         calls_this_month: int,
     *         revenue_cents_this_month: int,
     *         cost_cents_this_month: int,
     *         profit_cents_this_month: int,
     *     },
     *     monthly_series: list<array{
     *         month: string,
     *         revenue_cents: int,
     *         cost_cents: int,
     *         profit_cents: int,
     *         revenue_dollars: float,
     *         cost_dollars: float,
     *     }>,
     * }
     */
    protected function computeMetrics(): array
    {
        $orgCounts = Organization::query()
            ->selectRaw('status, COUNT(*) as total')
            ->groupBy('status')
            ->pluck('total', 'status');

        $activeAgents = Agent::query()
            ->where('status', AgentStatus::Active->value)
            ->count();

        $monthStart = now()->startOfMonth();
        $monthEnd = now()->endOfMonth();

        $monthAgg = CallTransaction::query()
            ->whereBetween('called_at', [$monthStart, $monthEnd])
            ->selectRaw('COUNT(*) as calls_count')
            ->selectRaw('COALESCE(SUM(revenue_cents), 0) as revenue_cents')
            ->selectRaw('COALESCE(SUM(cost_cents), 0) as cost_cents')
            ->first();

        $revenueThisMonth = (int) ($monthAgg?->getAttribute('revenue_cents') ?? 0);
        $costThisMonth = (int) ($monthAgg?->getAttribute('cost_cents') ?? 0);

        $monthExpr = DB::getDriverName() === 'sqlite'
            ? "strftime('%Y-%m', called_at)"
            : "DATE_FORMAT(called_at, '%Y-%m')";

        $seriesStart = now()->subMonths(11)->startOfMonth();

        $rows = CallTransaction::query()
            ->where('called_at', '>=', $seriesStart)
            ->selectRaw("{$monthExpr} as month")
            ->selectRaw('COALESCE(SUM(revenue_cents), 0) as revenue_cents')
            ->selectRaw('COALESCE(SUM(cost_cents), 0) as cost_cents')
            ->groupBy('month')
            ->orderBy('month')
            ->get();

        $monthlySeries = [];
        foreach ($rows as $row) {
            $rev = (int) $row->getAttribute('revenue_cents');
            $cost = (int) $row->getAttribute('cost_cents');
            $monthlySeries[] = [
                'month' => (string) $row->getAttribute('month'),
                'revenue_cents' => $rev,
                'cost_cents' => $cost,
                'profit_cents' => $rev - $cost,
                'revenue_dollars' => round($rev / 100, 2),
                'cost_dollars' => round($cost / 100, 2),
            ];
        }

        return [
            'stats' => [
                'active_organizations' => (int) ($orgCounts[OrgStatus::Active->value] ?? 0),
                'inactive_organizations' => (int) ($orgCounts[OrgStatus::Inactive->value] ?? 0),
                'active_agents' => $activeAgents,
                'calls_this_month' => (int) ($monthAgg?->getAttribute('calls_count') ?? 0),
                'revenue_cents_this_month' => $revenueThisMonth,
                'cost_cents_this_month' => $costThisMonth,
                'profit_cents_this_month' => $revenueThisMonth - $costThisMonth,
            ],
            'monthly_series' => $monthlySeries,
        ];
    }
}
