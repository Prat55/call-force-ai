import { Head, Link } from '@inertiajs/react';
import {
    Activity,
    ArrowUpRight,
    Bot,
    Building2,
    CreditCard,
    DollarSign,
    PhoneOutgoing,
} from 'lucide-react';
import {
    Area,
    AreaChart,
    Bar,
    BarChart,
    CartesianGrid,
    XAxis,
    YAxis,
} from 'recharts';
import { Badge } from '@/components/ui/badge';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import {
    ChartContainer,
    ChartLegend,
    ChartLegendContent,
    ChartTooltip,
    ChartTooltipContent,
    type ChartConfig,
} from '@/components/ui/chart';
import { dashboard } from '@/routes';
import { show as showCampaign } from '@/routes/campaigns';
import { show as showOrganization } from '@/routes/organizations';

type DashboardStats = {
    active_organizations: number;
    inactive_organizations: number;
    active_agents: number;
    total_agents: number;
    calls_this_month: number;
    avg_duration_seconds: number;
    revenue_cents_this_month: number;
    cost_cents_this_month: number;
    profit_cents_this_month: number;
    margin_percent_this_month: number;
};

type MonthlyPoint = {
    month: string;
    revenue_cents: number;
    cost_cents: number;
    profit_cents: number;
    revenue_dollars: number;
    cost_dollars: number;
    profit_dollars: number;
};

type DailyPoint = {
    day: string;
    calls: number;
    revenue_dollars: number;
};

type ContactOutcome = {
    status: string;
    count: number;
};

type TopOrganization = {
    id: number;
    name: string;
    calls_count: number;
    revenue_cents: number;
    profit_cents: number;
    margin_percent: number;
};

type RecentPayment = {
    id: number;
    organization_name: string;
    package_name: string;
    amount_cents: number;
    credits: number;
    status: string;
    created_at: string | null;
};

type RecentCampaign = {
    id: number;
    name: string;
    organization_name: string;
    agent_name: string;
    status: string;
    total_contacts: number;
    created_at: string | null;
};

type Props = {
    stats: DashboardStats;
    monthly_series: MonthlyPoint[];
    daily_volume: DailyPoint[];
    contact_outcomes: ContactOutcome[];
    top_organizations: TopOrganization[];
    recent_payments: RecentPayment[];
    recent_campaigns: RecentCampaign[];
};

const monthlyChartConfig = {
    revenue_dollars: {
        label: 'Revenue',
        color: 'var(--chart-1)',
    },
    cost_dollars: {
        label: 'Cost',
        color: 'var(--chart-2)',
    },
    profit_dollars: {
        label: 'Profit',
        color: 'var(--chart-3)',
    },
} satisfies ChartConfig;

const dailyChartConfig = {
    calls: {
        label: 'Calls',
        color: 'var(--chart-1)',
    },
} satisfies ChartConfig;

const outcomeChartConfig = {
    count: {
        label: 'Contacts',
        color: 'var(--chart-2)',
    },
} satisfies ChartConfig;

const formatCents = (cents: number): string => {
    const abs = Math.abs(cents) / 100;
    const formatted = abs.toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    });
    return cents < 0 ? `-$${formatted}` : `$${formatted}`;
};

export default function Dashboard({
    stats,
    monthly_series,
    daily_volume,
    contact_outcomes,
    top_organizations,
    recent_payments,
    recent_campaigns,
}: Props) {
    const profitPositive = stats.profit_cents_this_month >= 0;

    return (
        <>
            <Head title="Dashboard" />
            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <div>
                    <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
                    <p className="text-sm text-muted-foreground">
                        Platform overview, call volume, profitability, and recent activity.
                    </p>
                </div>

                {/* KPI Stat Cards */}
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between pb-2">
                            <CardTitle className="text-sm font-medium text-muted-foreground">
                                Organizations
                            </CardTitle>
                            <Building2 className="size-4 text-muted-foreground" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">
                                {stats.active_organizations.toLocaleString()} active
                            </div>
                            <p className="text-xs text-muted-foreground">
                                {stats.inactive_organizations.toLocaleString()} inactive
                            </p>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between pb-2">
                            <CardTitle className="text-sm font-medium text-muted-foreground">
                                Active Agents
                            </CardTitle>
                            <Bot className="size-4 text-muted-foreground" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">
                                {stats.active_agents.toLocaleString()}
                            </div>
                            <p className="text-xs text-muted-foreground">
                                Out of {stats.total_agents.toLocaleString()} total agents
                            </p>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between pb-2">
                            <CardTitle className="text-sm font-medium text-muted-foreground">
                                Calls This Month
                            </CardTitle>
                            <Activity className="size-4 text-muted-foreground" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">
                                {stats.calls_this_month.toLocaleString()}
                            </div>
                            <p className="text-xs text-muted-foreground">
                                Avg duration {stats.avg_duration_seconds}s · Rev{' '}
                                {formatCents(stats.revenue_cents_this_month)}
                            </p>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between pb-2">
                            <CardTitle className="text-sm font-medium text-muted-foreground">
                                Profit This Month
                            </CardTitle>
                            <DollarSign className="size-4 text-muted-foreground" />
                        </CardHeader>
                        <CardContent>
                            <div className="flex items-baseline gap-2">
                                <span
                                    className={`font-mono text-2xl font-bold ${
                                        profitPositive
                                            ? 'text-emerald-600 dark:text-emerald-400'
                                            : 'text-red-600 dark:text-red-400'
                                    }`}
                                >
                                    {profitPositive && stats.profit_cents_this_month > 0
                                        ? '+'
                                        : ''}
                                    {formatCents(stats.profit_cents_this_month)}
                                </span>
                                <Badge variant="outline" className="font-mono text-xs">
                                    {stats.margin_percent_this_month.toFixed(1)}%
                                </Badge>
                            </div>
                            <p className="text-xs text-muted-foreground">
                                Cost {formatCents(stats.cost_cents_this_month)}
                            </p>
                        </CardContent>
                    </Card>
                </div>

                {/* Primary Charts Row */}
                <div className="grid gap-4 lg:grid-cols-12">
                    <Card className="lg:col-span-8">
                        <CardHeader>
                            <CardTitle>Monthly Revenue, Cost &amp; Profit</CardTitle>
                            <CardDescription>
                                Last 12 months of platform unit economics (USD).
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            {monthly_series.length === 0 ? (
                                <div className="flex h-80 items-center justify-center rounded-md border border-dashed text-sm text-muted-foreground">
                                    No call transaction data recorded yet.
                                </div>
                            ) : (
                                <ChartContainer
                                    config={monthlyChartConfig}
                                    className="aspect-auto h-80 w-full"
                                >
                                    <BarChart accessibilityLayer data={monthly_series}>
                                        <CartesianGrid vertical={false} />
                                        <XAxis
                                            dataKey="month"
                                            tickLine={false}
                                            tickMargin={10}
                                            axisLine={false}
                                        />
                                        <YAxis
                                            tickLine={false}
                                            axisLine={false}
                                            tickFormatter={(value: number) => `$${value}`}
                                        />
                                        <ChartTooltip content={<ChartTooltipContent />} />
                                        <ChartLegend content={<ChartLegendContent />} />
                                        <Bar
                                            dataKey="revenue_dollars"
                                            fill="var(--color-revenue_dollars)"
                                            radius={[4, 4, 0, 0]}
                                        />
                                        <Bar
                                            dataKey="cost_dollars"
                                            fill="var(--color-cost_dollars)"
                                            radius={[4, 4, 0, 0]}
                                        />
                                        <Bar
                                            dataKey="profit_dollars"
                                            fill="var(--color-profit_dollars)"
                                            radius={[4, 4, 0, 0]}
                                        />
                                    </BarChart>
                                </ChartContainer>
                            )}
                        </CardContent>
                    </Card>

                    <Card className="lg:col-span-4">
                        <CardHeader>
                            <CardTitle>Daily Call Volume</CardTitle>
                            <CardDescription>
                                Completed calls over the last 14 days.
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            {daily_volume.length === 0 ? (
                                <div className="flex h-80 items-center justify-center rounded-md border border-dashed text-sm text-muted-foreground">
                                    No recent calls recorded.
                                </div>
                            ) : (
                                <ChartContainer
                                    config={dailyChartConfig}
                                    className="aspect-auto h-80 w-full"
                                >
                                    <AreaChart accessibilityLayer data={daily_volume}>
                                        <CartesianGrid vertical={false} />
                                        <XAxis
                                            dataKey="day"
                                            tickLine={false}
                                            tickMargin={8}
                                            axisLine={false}
                                            tickFormatter={(val: string) => val.slice(5)}
                                        />
                                        <YAxis tickLine={false} axisLine={false} width={35} />
                                        <ChartTooltip content={<ChartTooltipContent />} />
                                        <Area
                                            type="monotone"
                                            dataKey="calls"
                                            stroke="var(--color-calls)"
                                            fill="var(--color-calls)"
                                            fillOpacity={0.2}
                                        />
                                    </AreaChart>
                                </ChartContainer>
                            )}
                        </CardContent>
                    </Card>
                </div>

                {/* Secondary Row: Top Orgs, Campaign Outcomes, Recent Activity */}
                <div className="grid gap-4 lg:grid-cols-12">
                    <Card className="lg:col-span-4">
                        <CardHeader>
                            <CardTitle>Top Organizations</CardTitle>
                            <CardDescription>
                                Highest cumulative profit across all calls.
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            {top_organizations.length === 0 ? (
                                <p className="py-8 text-center text-sm text-muted-foreground">
                                    No call data yet.
                                </p>
                            ) : (
                                <div className="space-y-3">
                                    {top_organizations.map((org) => (
                                        <Link
                                            key={org.id}
                                            href={showOrganization(org.id).url}
                                            className="flex items-center justify-between rounded-md border p-3 transition-colors hover:bg-muted/40"
                                        >
                                            <div className="min-w-0">
                                                <div className="flex items-center gap-1 truncate font-medium">
                                                    <span className="truncate">{org.name}</span>
                                                    <ArrowUpRight className="size-3.5 shrink-0 text-muted-foreground" />
                                                </div>
                                                <div className="text-xs text-muted-foreground">
                                                    {org.calls_count.toLocaleString()} calls ·{' '}
                                                    {formatCents(org.revenue_cents)} rev
                                                </div>
                                            </div>
                                            <div className="text-right font-mono">
                                                <div className="text-sm font-semibold text-emerald-600 dark:text-emerald-400">
                                                    +{formatCents(org.profit_cents)}
                                                </div>
                                                <div className="text-xs text-muted-foreground">
                                                    {org.margin_percent.toFixed(1)}%
                                                </div>
                                            </div>
                                        </Link>
                                    ))}
                                </div>
                            )}
                        </CardContent>
                    </Card>

                    <Card className="lg:col-span-4">
                        <CardHeader>
                            <CardTitle>Campaign Contact Outcomes</CardTitle>
                            <CardDescription>
                                Distribution of contact statuses across campaigns.
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            {contact_outcomes.length === 0 ? (
                                <div className="flex h-64 items-center justify-center rounded-md border border-dashed text-sm text-muted-foreground">
                                    No campaign contacts yet.
                                </div>
                            ) : (
                                <ChartContainer
                                    config={outcomeChartConfig}
                                    className="aspect-auto h-64 w-full"
                                >
                                    <BarChart
                                        accessibilityLayer
                                        data={contact_outcomes}
                                        layout="vertical"
                                    >
                                        <CartesianGrid horizontal={false} />
                                        <XAxis type="number" hide />
                                        <YAxis
                                            dataKey="status"
                                            type="category"
                                            tickLine={false}
                                            axisLine={false}
                                            width={90}
                                        />
                                        <ChartTooltip content={<ChartTooltipContent />} />
                                        <Bar
                                            dataKey="count"
                                            fill="var(--color-count)"
                                            radius={[0, 4, 4, 0]}
                                        />
                                    </BarChart>
                                </ChartContainer>
                            )}
                        </CardContent>
                    </Card>

                    <Card className="lg:col-span-4">
                        <CardHeader>
                            <CardTitle>Recent Activity</CardTitle>
                            <CardDescription>
                                Latest package purchases and outbound campaigns.
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="space-y-2">
                                <div className="flex items-center gap-1.5 text-xs font-medium uppercase text-muted-foreground">
                                    <CreditCard className="size-3.5" />
                                    Recent Payments
                                </div>
                                {recent_payments.length === 0 ? (
                                    <p className="text-xs text-muted-foreground">
                                        No payments yet.
                                    </p>
                                ) : (
                                    <div className="space-y-2">
                                        {recent_payments.slice(0, 3).map((payment) => (
                                            <div
                                                key={payment.id}
                                                className="flex items-center justify-between text-xs"
                                            >
                                                <div className="min-w-0 truncate">
                                                    <span className="font-medium">
                                                        {payment.organization_name}
                                                    </span>{' '}
                                                    <span className="text-muted-foreground">
                                                        · {payment.package_name}
                                                    </span>
                                                </div>
                                                <div className="flex items-center gap-1.5 shrink-0">
                                                    <span className="font-mono">
                                                        {formatCents(payment.amount_cents)}
                                                    </span>
                                                    <Badge
                                                        variant={
                                                            payment.status === 'paid'
                                                                ? 'default'
                                                                : payment.status === 'failed'
                                                                  ? 'destructive'
                                                                  : 'secondary'
                                                        }
                                                        className="px-1.5 py-0 text-[10px]"
                                                    >
                                                        {payment.status}
                                                    </Badge>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>

                            <div className="space-y-2 border-t pt-3">
                                <div className="flex items-center gap-1.5 text-xs font-medium uppercase text-muted-foreground">
                                    <PhoneOutgoing className="size-3.5" />
                                    Recent Campaigns
                                </div>
                                {recent_campaigns.length === 0 ? (
                                    <p className="text-xs text-muted-foreground">
                                        No campaigns yet.
                                    </p>
                                ) : (
                                    <div className="space-y-2">
                                        {recent_campaigns.slice(0, 3).map((camp) => (
                                            <Link
                                                key={camp.id}
                                                href={showCampaign(camp.id).url}
                                                className="flex items-center justify-between text-xs hover:underline"
                                            >
                                                <div className="min-w-0 truncate">
                                                    <span className="font-medium">{camp.name}</span>{' '}
                                                    <span className="text-muted-foreground">
                                                        · {camp.organization_name}
                                                    </span>
                                                </div>
                                                <Badge
                                                    variant="outline"
                                                    className="shrink-0 px-1.5 py-0 text-[10px]"
                                                >
                                                    {camp.status}
                                                </Badge>
                                            </Link>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </>
    );
}

Dashboard.layout = {
    breadcrumbs: [
        {
            title: 'Dashboard',
            href: dashboard(),
        },
    ],
};
