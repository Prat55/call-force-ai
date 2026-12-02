import { Head } from '@inertiajs/react';
import { Activity, Bot, Building2, DollarSign } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
    ChartContainer,
    ChartLegend,
    ChartLegendContent,
    ChartTooltip,
    ChartTooltipContent,
    type ChartConfig,
} from '@/components/ui/chart';
import { dashboard } from '@/routes';

type DashboardStats = {
    active_organizations: number;
    inactive_organizations: number;
    active_agents: number;
    calls_this_month: number;
    revenue_cents_this_month: number;
    cost_cents_this_month: number;
    profit_cents_this_month: number;
};

type MonthlyPoint = {
    month: string;
    revenue_cents: number;
    cost_cents: number;
    profit_cents: number;
    revenue_dollars: number;
    cost_dollars: number;
};

type Props = {
    stats: DashboardStats;
    monthly_series: MonthlyPoint[];
};

const chartConfig = {
    revenue_dollars: {
        label: 'Revenue',
        color: 'var(--chart-1)',
    },
    cost_dollars: {
        label: 'Cost',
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

export default function Dashboard({ stats, monthly_series }: Props) {
    const profitPositive = stats.profit_cents_this_month >= 0;

    return (
        <>
            <Head title="Dashboard" />
            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <div>
                    <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
                    <p className="text-sm text-muted-foreground">
                        Platform overview, active capacity, and monthly revenue vs cost.
                    </p>
                </div>

                {/* Stat Cards */}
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
                                Across all organizations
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
                                Revenue {formatCents(stats.revenue_cents_this_month)}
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
                            <div
                                className={`font-mono text-2xl font-bold ${
                                    profitPositive
                                        ? 'text-emerald-600 dark:text-emerald-400'
                                        : 'text-red-600 dark:text-red-400'
                                }`}
                            >
                                {profitPositive && stats.profit_cents_this_month > 0 ? '+' : ''}
                                {formatCents(stats.profit_cents_this_month)}
                            </div>
                            <p className="text-xs text-muted-foreground">
                                Cost {formatCents(stats.cost_cents_this_month)}
                            </p>
                        </CardContent>
                    </Card>
                </div>

                {/* Monthly Revenue vs Cost Chart */}
                <Card>
                    <CardHeader>
                        <CardTitle>Monthly Revenue vs Cost</CardTitle>
                        <CardDescription>
                            Last 12 months of call revenue and platform cost (USD).
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        {monthly_series.length === 0 ? (
                            <div className="flex h-80 items-center justify-center rounded-md border border-dashed text-sm text-muted-foreground">
                                No call transaction data recorded yet.
                            </div>
                        ) : (
                            <ChartContainer
                                config={chartConfig}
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
                                </BarChart>
                            </ChartContainer>
                        )}
                    </CardContent>
                </Card>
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
