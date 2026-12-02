import { Head, router } from '@inertiajs/react';
import { Download, SlidersHorizontal, X } from 'lucide-react';
import { useState } from 'react';
import { OrganizationCombobox } from '@/components/organization-combobox';
import { Pagination } from '@/components/pagination';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import {
    Sheet,
    SheetContent,
    SheetDescription,
    SheetFooter,
    SheetHeader,
    SheetTitle,
} from '@/components/ui/sheet';
import { usePermission } from '@/hooks/use-permission';
import { exportMethod as exportFinance, index as financeIndex } from '@/routes/finance';
import type { BreadcrumbItem } from '@/types';
import type {
    CallTransaction,
    OrganizationOption,
    OrgFinanceTotal,
    PaginatedResponse,
} from '@/types/models';

type AgentOption = {
    id: number;
    name: string;
};

type Filters = {
    organization_id?: string;
    agent_id?: string;
    date_from?: string;
    date_to?: string;
    profit_filter?: string;
    tab?: string;
};

type Props = {
    ledger: PaginatedResponse<CallTransaction>;
    orgTotals: PaginatedResponse<OrgFinanceTotal>;
    filters: Filters;
    organizations: OrganizationOption[];
    agents: AgentOption[];
};

const breadcrumbs: BreadcrumbItem[] = [
    {
        title: 'Finance',
        href: financeIndex().url,
    },
];

const formatCents = (cents: number): string => {
    const abs = Math.abs(cents) / 100;
    const formatted = abs.toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    });
    return cents < 0 ? `-$${formatted}` : `$${formatted}`;
};

const formatSignedProfit = (cents: number): string => {
    if (cents > 0) {
        return `+${formatCents(cents)}`;
    }
    return formatCents(cents);
};

export default function FinanceIndex({
    ledger,
    orgTotals,
    filters,
    organizations,
    agents,
}: Props) {
    const { can } = usePermission();
    const canExport = can('finance.export');

    const [activeTab, setActiveTab] = useState<'ledger' | 'totals'>(
        filters.tab === 'totals' ? 'totals' : 'ledger',
    );
    const [filterDrawerOpen, setFilterDrawerOpen] = useState(false);

    const [filterState, setFilterState] = useState<Filters>({
        organization_id: filters.organization_id ?? '',
        agent_id: filters.agent_id ?? '',
        date_from: filters.date_from ?? '',
        date_to: filters.date_to ?? '',
        profit_filter: filters.profit_filter ?? '',
        tab: filters.tab ?? 'ledger',
    });

    const applyFilters = (nextFilters: Filters) => {
        setFilterState(nextFilters);
        const query: Record<string, string> = {};
        Object.entries(nextFilters).forEach(([key, value]) => {
            if (value !== undefined && value !== '') {
                query[key] = value;
            }
        });
        router.get(financeIndex().url, query, {
            preserveState: true,
            replace: true,
        });
    };

    const resetFilters = () => {
        applyFilters({
            organization_id: '',
            agent_id: '',
            date_from: '',
            date_to: '',
            profit_filter: '',
            tab: activeTab,
        });
    };

    const exportUrl = () => {
        const params = new URLSearchParams();
        Object.entries({ ...filterState, tab: activeTab }).forEach(([key, value]) => {
            if (value) {
                params.set(key, value);
            }
        });
        const qs = params.toString();
        return qs ? `${exportFinance().url}?${qs}` : exportFinance().url;
    };

    const activeFilterCount = [
        filterState.organization_id,
        filterState.agent_id,
        filterState.date_from,
        filterState.date_to,
        filterState.profit_filter,
    ].filter((v) => v !== undefined && v !== '').length;

    return (
        <>
            <Head title="Finance" />

            <div className="flex flex-1 flex-col gap-4 p-4 md:p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <h1 className="text-2xl font-semibold tracking-tight">Finance</h1>
                        <p className="text-sm text-muted-foreground">
                            Per-call cost vs revenue ledger and organization profit &amp; margin
                            totals.
                        </p>
                    </div>

                    {canExport && (
                        <Button variant="outline" asChild>
                            <a href={exportUrl()}>
                                <Download className="mr-2 size-4" />
                                Export {activeTab === 'totals' ? 'Org Totals' : 'Ledger'} CSV
                            </a>
                        </Button>
                    )}
                </div>

                {/* Tabs + Quick Profit/Loss Toggle + Filter Drawer Trigger */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-3">
                    <div className="flex items-center gap-2">
                        <Button
                            variant={activeTab === 'ledger' ? 'default' : 'ghost'}
                            size="sm"
                            onClick={() => {
                                setActiveTab('ledger');
                                setFilterState((prev) => ({ ...prev, tab: 'ledger' }));
                            }}
                        >
                            Per-Call Ledger
                        </Button>
                        <Button
                            variant={activeTab === 'totals' ? 'default' : 'ghost'}
                            size="sm"
                            onClick={() => {
                                setActiveTab('totals');
                                setFilterState((prev) => ({ ...prev, tab: 'totals' }));
                            }}
                        >
                            Organization Totals
                        </Button>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        <div className="flex items-center rounded-md border p-0.5">
                            {[
                                { label: 'All', value: '' },
                                { label: 'Profit Only', value: 'profit' },
                                { label: 'Loss Only', value: 'loss' },
                            ].map((opt) => (
                                <Button
                                    key={opt.label}
                                    type="button"
                                    size="sm"
                                    variant={
                                        (filterState.profit_filter ?? '') === opt.value
                                            ? 'secondary'
                                            : 'ghost'
                                    }
                                    className="h-7 px-2.5 text-xs"
                                    onClick={() =>
                                        applyFilters({
                                            ...filterState,
                                            profit_filter: opt.value,
                                            tab: activeTab,
                                        })
                                    }
                                >
                                    {opt.label}
                                </Button>
                            ))}
                        </div>

                        {activeFilterCount > 0 && (
                            <Button variant="ghost" size="sm" onClick={resetFilters}>
                                <X className="mr-1.5 size-4" />
                                Reset
                            </Button>
                        )}

                        <Button variant="outline" onClick={() => setFilterDrawerOpen(true)}>
                            <SlidersHorizontal className="mr-2 size-4" />
                            Filters
                            {activeFilterCount > 0 && (
                                <Badge variant="secondary" className="ml-2 px-1.5 py-0 text-xs">
                                    {activeFilterCount}
                                </Badge>
                            )}
                        </Button>
                    </div>
                </div>

                {activeTab === 'ledger' ? (
                    <div className="overflow-hidden rounded-lg border bg-card">
                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-sm">
                                <thead className="border-b bg-muted/40 text-xs uppercase text-muted-foreground">
                                    <tr>
                                        <th className="px-4 py-3">Organization</th>
                                        <th className="px-4 py-3">Agent</th>
                                        <th className="px-4 py-3 text-right">Duration</th>
                                        <th className="px-4 py-3 text-right">Cost</th>
                                        <th className="px-4 py-3 text-right">Revenue</th>
                                        <th className="px-4 py-3 text-right">Profit / Loss</th>
                                        <th className="px-4 py-3">Called At</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y">
                                    {ledger.data.length === 0 ? (
                                        <tr>
                                            <td
                                                colSpan={7}
                                                className="px-4 py-12 text-center text-muted-foreground"
                                            >
                                                No call transactions match your filters.
                                            </td>
                                        </tr>
                                    ) : (
                                        ledger.data.map((tx) => (
                                            <tr key={tx.id} className="hover:bg-muted/30">
                                                <td className="px-4 py-3 font-medium">
                                                    {tx.organization_name ??
                                                        `#${tx.organization_id}`}
                                                </td>
                                                <td className="px-4 py-3">
                                                    {tx.agent_name ?? `#${tx.agent_id}`}
                                                </td>
                                                <td className="px-4 py-3 text-right font-mono">
                                                    {tx.duration_seconds}s
                                                </td>
                                                <td className="px-4 py-3 text-right font-mono">
                                                    {formatCents(tx.cost_cents)}
                                                </td>
                                                <td className="px-4 py-3 text-right font-mono">
                                                    {formatCents(tx.revenue_cents)}
                                                </td>
                                                <td
                                                    className={`px-4 py-3 text-right font-mono font-medium ${
                                                        tx.profit_cents >= 0
                                                            ? 'text-emerald-600 dark:text-emerald-400'
                                                            : 'text-red-600 dark:text-red-400'
                                                    }`}
                                                >
                                                    {formatSignedProfit(tx.profit_cents)}
                                                </td>
                                                <td className="px-4 py-3 text-xs text-muted-foreground">
                                                    {new Date(tx.called_at).toLocaleString()}
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>
                        <Pagination meta={ledger.meta} links={ledger.links} />
                    </div>
                ) : (
                    <div className="overflow-hidden rounded-lg border bg-card">
                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-sm">
                                <thead className="border-b bg-muted/40 text-xs uppercase text-muted-foreground">
                                    <tr>
                                        <th className="px-4 py-3">Organization</th>
                                        <th className="px-4 py-3 text-right">Calls</th>
                                        <th className="px-4 py-3 text-right">Duration</th>
                                        <th className="px-4 py-3 text-right">Revenue</th>
                                        <th className="px-4 py-3 text-right">Cost</th>
                                        <th className="px-4 py-3 text-right">Profit / Loss</th>
                                        <th className="px-4 py-3 text-right">Margin %</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y">
                                    {orgTotals.data.length === 0 ? (
                                        <tr>
                                            <td
                                                colSpan={7}
                                                className="px-4 py-12 text-center text-muted-foreground"
                                            >
                                                No organization totals match your filters.
                                            </td>
                                        </tr>
                                    ) : (
                                        orgTotals.data.map((row) => (
                                            <tr
                                                key={row.organization_id}
                                                className="hover:bg-muted/30"
                                            >
                                                <td className="px-4 py-3 font-medium">
                                                    {row.organization_name}
                                                </td>
                                                <td className="px-4 py-3 text-right font-mono">
                                                    {row.calls_count.toLocaleString()}
                                                </td>
                                                <td className="px-4 py-3 text-right font-mono">
                                                    {row.total_duration_seconds.toLocaleString()}s
                                                </td>
                                                <td className="px-4 py-3 text-right font-mono">
                                                    {formatCents(row.revenue_cents)}
                                                </td>
                                                <td className="px-4 py-3 text-right font-mono">
                                                    {formatCents(row.cost_cents)}
                                                </td>
                                                <td
                                                    className={`px-4 py-3 text-right font-mono font-medium ${
                                                        row.profit_cents >= 0
                                                            ? 'text-emerald-600 dark:text-emerald-400'
                                                            : 'text-red-600 dark:text-red-400'
                                                    }`}
                                                >
                                                    {formatSignedProfit(row.profit_cents)}
                                                </td>
                                                <td
                                                    className={`px-4 py-3 text-right font-mono ${
                                                        row.margin_percent >= 0
                                                            ? 'text-emerald-600 dark:text-emerald-400'
                                                            : 'text-red-600 dark:text-red-400'
                                                    }`}
                                                >
                                                    {row.margin_percent.toFixed(2)}%
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>
                        <Pagination meta={orgTotals.meta} links={orgTotals.links} />
                    </div>
                )}
            </div>

            {/* Filter Drawer */}
            <Sheet open={filterDrawerOpen} onOpenChange={setFilterDrawerOpen}>
                <SheetContent className="overflow-y-auto sm:max-w-sm">
                    <SheetHeader>
                        <SheetTitle>Filter Finance</SheetTitle>
                        <SheetDescription>
                            Filter transactions and totals by organization, agent, date range, and
                            profitability.
                        </SheetDescription>
                    </SheetHeader>

                    <div className="mt-6 space-y-4 px-4">
                        <div className="space-y-1.5">
                            <Label>Organization</Label>
                            <OrganizationCombobox
                                organizations={organizations}
                                value={filterState.organization_id ?? ''}
                                onChange={(value) =>
                                    setFilterState({ ...filterState, organization_id: value })
                                }
                                allowAll
                                allLabel="All organizations"
                            />
                        </div>

                        {activeTab === 'ledger' && (
                            <div className="space-y-1.5">
                                <Label>Agent</Label>
                                <Select
                                    value={filterState.agent_id || 'all'}
                                    onValueChange={(value) =>
                                        setFilterState({
                                            ...filterState,
                                            agent_id: value === 'all' ? '' : value,
                                        })
                                    }
                                >
                                    <SelectTrigger className="w-full">
                                        <SelectValue placeholder="All agents" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="all">All agents</SelectItem>
                                        {agents.map((agent) => (
                                            <SelectItem key={agent.id} value={String(agent.id)}>
                                                {agent.name}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                        )}

                        <div className="grid grid-cols-2 gap-3">
                            <div className="space-y-1.5">
                                <Label>Date From</Label>
                                <Input
                                    type="date"
                                    value={filterState.date_from ?? ''}
                                    onChange={(e) =>
                                        setFilterState({
                                            ...filterState,
                                            date_from: e.target.value,
                                        })
                                    }
                                />
                            </div>
                            <div className="space-y-1.5">
                                <Label>Date To</Label>
                                <Input
                                    type="date"
                                    value={filterState.date_to ?? ''}
                                    onChange={(e) =>
                                        setFilterState({
                                            ...filterState,
                                            date_to: e.target.value,
                                        })
                                    }
                                />
                            </div>
                        </div>

                        <div className="space-y-1.5">
                            <Label>Profitability</Label>
                            <Select
                                value={filterState.profit_filter || 'all'}
                                onValueChange={(value) =>
                                    setFilterState({
                                        ...filterState,
                                        profit_filter: value === 'all' ? '' : value,
                                    })
                                }
                            >
                                <SelectTrigger className="w-full">
                                    <SelectValue placeholder="All" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">All</SelectItem>
                                    <SelectItem value="profit">Profit Only</SelectItem>
                                    <SelectItem value="loss">Loss Only</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </div>

                    <SheetFooter className="mt-6 px-4">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => {
                                resetFilters();
                                setFilterDrawerOpen(false);
                            }}
                        >
                            Reset
                        </Button>
                        <Button
                            type="button"
                            onClick={() => {
                                applyFilters({ ...filterState, tab: activeTab });
                                setFilterDrawerOpen(false);
                            }}
                        >
                            Apply Filters
                        </Button>
                    </SheetFooter>
                </SheetContent>
            </Sheet>
        </>
    );
}

FinanceIndex.layout = {
    breadcrumbs,
};
