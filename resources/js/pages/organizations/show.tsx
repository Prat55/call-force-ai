import { Head, Link, setLayoutProps } from '@inertiajs/react';
import { ArrowLeft } from 'lucide-react';
import { Pagination } from '@/components/pagination';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { index as organizationsIndex, show as showOrganization } from '@/routes/organizations';
import type { Agent, Organization, PaginatedResponse, WalletTransaction } from '@/types/models';

type Props = {
    organization: Organization;
    agents: PaginatedResponse<Agent>;
    transactions: PaginatedResponse<WalletTransaction>;
};

export default function OrganizationShow({ organization, agents, transactions }: Props) {
    setLayoutProps({
        breadcrumbs: [
            {
                title: 'Organizations',
                href: organizationsIndex().url,
            },
            {
                title: organization.name,
                href: showOrganization(organization.id).url,
            },
        ],
    });

    return (
        <>
            <Head title={organization.name} />

            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                        <Button variant="outline" size="icon" asChild>
                            <Link href={organizationsIndex().url}>
                                <ArrowLeft className="size-4" />
                            </Link>
                        </Button>
                        <div>
                            <div className="flex items-center gap-2">
                                <h1 className="text-2xl font-semibold tracking-tight">
                                    {organization.name}
                                </h1>
                                <Badge
                                    variant={
                                        organization.status === 'active'
                                            ? 'default'
                                            : 'secondary'
                                    }
                                >
                                    {organization.status}
                                </Badge>
                            </div>
                            <p className="text-sm text-muted-foreground">
                                {organization.email} · {organization.slug}
                            </p>
                        </div>
                    </div>
                </div>

                {/* Summary Cards */}
                <div className="grid gap-4 md:grid-cols-3">
                    <Card>
                        <CardHeader className="pb-2">
                            <CardTitle className="text-sm font-medium text-muted-foreground">
                                Wallet Balance
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="font-mono text-2xl font-bold">
                                {(organization.wallet_balance_credits ?? 0).toLocaleString()} credits
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader className="pb-2">
                            <CardTitle className="text-sm font-medium text-muted-foreground">
                                Concurrency Limit
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">
                                {organization.concurrency_limit} concurrent calls
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader className="pb-2">
                            <CardTitle className="text-sm font-medium text-muted-foreground">
                                Feature Flags
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="flex flex-wrap gap-2">
                            <Badge variant={organization.sms_enabled ? 'default' : 'outline'}>
                                SMS: {organization.sms_enabled ? 'On' : 'Off'}
                            </Badge>
                            <Badge
                                variant={
                                    organization.call_transfer_enabled ? 'default' : 'outline'
                                }
                            >
                                Transfer: {organization.call_transfer_enabled ? 'On' : 'Off'}
                            </Badge>
                            <Badge
                                variant={
                                    organization.caller_memory_enabled ? 'default' : 'outline'
                                }
                            >
                                Memory: {organization.caller_memory_enabled ? 'On' : 'Off'}
                            </Badge>
                        </CardContent>
                    </Card>
                </div>

                {/* Agents List */}
                <Card>
                    <CardHeader>
                        <CardTitle>Agents</CardTitle>
                    </CardHeader>
                    <CardContent className="p-0">
                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-sm">
                                <thead className="border-y bg-muted/40 text-xs uppercase text-muted-foreground">
                                    <tr>
                                        <th className="px-4 py-3">Name</th>
                                        <th className="px-4 py-3">Phone</th>
                                        <th className="px-4 py-3">Direction / Type</th>
                                        <th className="px-4 py-3">Voice</th>
                                        <th className="px-4 py-3">Status</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y">
                                    {agents.data.length === 0 ? (
                                        <tr>
                                            <td
                                                colSpan={5}
                                                className="px-4 py-8 text-center text-muted-foreground"
                                            >
                                                No agents assigned to this organization.
                                            </td>
                                        </tr>
                                    ) : (
                                        agents.data.map((agent) => (
                                            <tr key={agent.id}>
                                                <td className="px-4 py-3 font-medium">
                                                    {agent.name}
                                                </td>
                                                <td className="px-4 py-3 font-mono text-xs">
                                                    {agent.phone_number}
                                                </td>
                                                <td className="px-4 py-3">
                                                    <span className="capitalize">{agent.direction}</span> ·{' '}
                                                    <span className="uppercase">{agent.call_type}</span>
                                                </td>
                                                <td className="px-4 py-3 capitalize">{agent.voice}</td>
                                                <td className="px-4 py-3">
                                                    <Badge
                                                        variant={
                                                            agent.status === 'active'
                                                                ? 'default'
                                                                : 'secondary'
                                                        }
                                                    >
                                                        {agent.status}
                                                    </Badge>
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>
                        <Pagination meta={agents.meta} links={agents.links} />
                    </CardContent>
                </Card>

                {/* Wallet Transactions */}
                <Card>
                    <CardHeader>
                        <CardTitle>Wallet Transactions</CardTitle>
                    </CardHeader>
                    <CardContent className="p-0">
                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-sm">
                                <thead className="border-y bg-muted/40 text-xs uppercase text-muted-foreground">
                                    <tr>
                                        <th className="px-4 py-3">Type</th>
                                        <th className="px-4 py-3 text-right">Credits</th>
                                        <th className="px-4 py-3 text-right">Balance After</th>
                                        <th className="px-4 py-3">Reference</th>
                                        <th className="px-4 py-3">Date</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y">
                                    {transactions.data.length === 0 ? (
                                        <tr>
                                            <td
                                                colSpan={5}
                                                className="px-4 py-8 text-center text-muted-foreground"
                                            >
                                                No wallet transactions yet.
                                            </td>
                                        </tr>
                                    ) : (
                                        transactions.data.map((tx) => (
                                            <tr key={tx.id}>
                                                <td className="px-4 py-3">
                                                    <Badge variant="outline">{tx.type}</Badge>
                                                </td>
                                                <td
                                                    className={`px-4 py-3 text-right font-mono ${
                                                        tx.credits >= 0
                                                            ? 'text-emerald-600'
                                                            : 'text-red-600'
                                                    }`}
                                                >
                                                    {tx.credits >= 0
                                                        ? `+${tx.credits.toLocaleString()}`
                                                        : tx.credits.toLocaleString()}
                                                </td>
                                                <td className="px-4 py-3 text-right font-mono">
                                                    {tx.balance_after.toLocaleString()}
                                                </td>
                                                <td className="px-4 py-3 text-xs text-muted-foreground">
                                                    {tx.reference_type} #{tx.reference_id}
                                                </td>
                                                <td className="px-4 py-3 text-xs text-muted-foreground">
                                                    {tx.created_at
                                                        ? new Date(tx.created_at).toLocaleString()
                                                        : '—'}
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>
                        <Pagination meta={transactions.meta} links={transactions.links} />
                    </CardContent>
                </Card>
            </div>
        </>
    );
}
