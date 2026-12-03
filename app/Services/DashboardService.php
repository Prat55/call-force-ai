<?php

declare(strict_types=1);

namespace App\Services;

use App\Enums\AgentStatus;
use App\Enums\OrgStatus;
use App\Models\Agent;
use App\Models\CallTransaction;
use App\Models\Campaign;
use App\Models\CampaignContact;
use App\Models\Organization;
use App\Models\Payment;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;

class DashboardService
{
    /**
     * @return array<string, mixed>
     */
    public function metrics(): array
    {
        if (app()->environment('testing')) {
            return $this->computeMetrics();
        }

        return Cache::remember('dashboard.metrics.v2', 60, fn (): array => $this->computeMetrics());
    }

    /**
     * @return array<string, mixed>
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

        $totalAgents = Agent::query()->count();

        $monthStart = now()->startOfMonth();
        $monthEnd = now()->endOfMonth();

        $monthAgg = CallTransaction::query()
            ->whereBetween('called_at', [$monthStart, $monthEnd])
            ->selectRaw('COUNT(*) as calls_count')
            ->selectRaw('COALESCE(AVG(duration_seconds), 0) as avg_duration_seconds')
            ->selectRaw('COALESCE(SUM(revenue_cents), 0) as revenue_cents')
            ->selectRaw('COALESCE(SUM(cost_cents), 0) as cost_cents')
            ->first();

        $revenueThisMonth = (int) ($monthAgg?->getAttribute('revenue_cents') ?? 0);
        $costThisMonth = (int) ($monthAgg?->getAttribute('cost_cents') ?? 0);
        $profitThisMonth = $revenueThisMonth - $costThisMonth;
        $marginThisMonth = $revenueThisMonth > 0
            ? round(($profitThisMonth / $revenueThisMonth) * 100, 1)
            : 0.0;

        $driver = DB::getDriverName();
        $monthExpr = $driver === 'sqlite'
            ? "strftime('%Y-%m', called_at)"
            : "DATE_FORMAT(called_at, '%Y-%m')";
        $dayExpr = $driver === 'sqlite'
            ? "strftime('%Y-%m-%d', called_at)"
            : "DATE_FORMAT(called_at, '%Y-%m-%d')";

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
            $profit = $rev - $cost;
            $monthlySeries[] = [
                'month' => (string) $row->getAttribute('month'),
                'revenue_cents' => $rev,
                'cost_cents' => $cost,
                'profit_cents' => $profit,
                'revenue_dollars' => round($rev / 100, 2),
                'cost_dollars' => round($cost / 100, 2),
                'profit_dollars' => round($profit / 100, 2),
            ];
        }

        $dailyStart = now()->subDays(13)->startOfDay();
        $dailyRows = CallTransaction::query()
            ->where('called_at', '>=', $dailyStart)
            ->selectRaw("{$dayExpr} as day")
            ->selectRaw('COUNT(*) as calls_count')
            ->selectRaw('COALESCE(SUM(revenue_cents), 0) as revenue_cents')
            ->groupBy('day')
            ->orderBy('day')
            ->get();

        $dailyVolume = [];
        foreach ($dailyRows as $row) {
            $dailyVolume[] = [
                'day' => (string) $row->getAttribute('day'),
                'calls' => (int) $row->getAttribute('calls_count'),
                'revenue_dollars' => round(((int) $row->getAttribute('revenue_cents')) / 100, 2),
            ];
        }

        $outcomeRows = CampaignContact::query()
            ->selectRaw('status, COUNT(*) as total')
            ->groupBy('status')
            ->orderByDesc('total')
            ->get();

        $contactOutcomes = [];
        foreach ($outcomeRows as $row) {
            $contactOutcomes[] = [
                'status' => (string) $row->getAttribute('status'),
                'count' => (int) $row->getAttribute('total'),
            ];
        }

        $topOrgRows = CallTransaction::query()
            ->join('organizations', 'organizations.id', '=', 'call_transactions.organization_id')
            ->selectRaw('call_transactions.organization_id, organizations.name as organization_name')
            ->selectRaw('COUNT(*) as calls_count')
            ->selectRaw('COALESCE(SUM(call_transactions.revenue_cents), 0) as revenue_cents')
            ->selectRaw('COALESCE(SUM(call_transactions.revenue_cents - call_transactions.cost_cents), 0) as profit_cents')
            ->groupBy('call_transactions.organization_id', 'organizations.name')
            ->orderByDesc('profit_cents')
            ->limit(5)
            ->get();

        $topOrganizations = [];
        foreach ($topOrgRows as $row) {
            $rev = (int) $row->getAttribute('revenue_cents');
            $profit = (int) $row->getAttribute('profit_cents');
            $topOrganizations[] = [
                'id' => (int) $row->getAttribute('organization_id'),
                'name' => (string) $row->getAttribute('organization_name'),
                'calls_count' => (int) $row->getAttribute('calls_count'),
                'revenue_cents' => $rev,
                'profit_cents' => $profit,
                'margin_percent' => $rev > 0 ? round(($profit / $rev) * 100, 1) : 0.0,
            ];
        }

        $recentPayments = Payment::query()
            ->with(['organization:id,name', 'package:id,name'])
            ->latest('id')
            ->limit(5)
            ->get()
            ->map(fn (Payment $payment): array => [
                'id' => $payment->id,
                'organization_name' => $payment->organization->name,
                'package_name' => $payment->package->name,
                'amount_cents' => $payment->amount_cents,
                'credits' => $payment->credits,
                'status' => $payment->status->value,
                'created_at' => $payment->created_at?->toIso8601String(),
            ])
            ->all();

        $recentCampaigns = Campaign::query()
            ->with(['organization:id,name', 'agent:id,name'])
            ->latest('id')
            ->limit(5)
            ->get()
            ->map(fn (Campaign $campaign): array => [
                'id' => $campaign->id,
                'name' => $campaign->name,
                'organization_name' => $campaign->organization->name,
                'agent_name' => $campaign->agent->name,
                'status' => $campaign->status->value,
                'total_contacts' => $campaign->total_contacts,
                'created_at' => $campaign->created_at?->toIso8601String(),
            ])
            ->all();

        return [
            'stats' => [
                'active_organizations' => (int) ($orgCounts[OrgStatus::Active->value] ?? 0),
                'inactive_organizations' => (int) ($orgCounts[OrgStatus::Inactive->value] ?? 0),
                'active_agents' => $activeAgents,
                'total_agents' => $totalAgents,
                'calls_this_month' => (int) ($monthAgg?->getAttribute('calls_count') ?? 0),
                'avg_duration_seconds' => (int) round((float) ($monthAgg?->getAttribute('avg_duration_seconds') ?? 0)),
                'revenue_cents_this_month' => $revenueThisMonth,
                'cost_cents_this_month' => $costThisMonth,
                'profit_cents_this_month' => $profitThisMonth,
                'margin_percent_this_month' => $marginThisMonth,
            ],
            'monthly_series' => $monthlySeries,
            'daily_volume' => $dailyVolume,
            'contact_outcomes' => $contactOutcomes,
            'top_organizations' => $topOrganizations,
            'recent_payments' => $recentPayments,
            'recent_campaigns' => $recentCampaigns,
        ];
    }
}
