import { Head, router, useForm } from '@inertiajs/react';
import { CreditCard, KeyRound, Search, SlidersHorizontal, X } from 'lucide-react';
import { useState } from 'react';
import InputError from '@/components/input-error';
import { Pagination } from '@/components/pagination';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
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
import {
    checkout as checkoutPayment,
    index as paymentsIndex,
} from '@/routes/payments';
import { update as updateGateway } from '@/routes/payments/gateway';
import type { BreadcrumbItem } from '@/types';
import type { OrganizationOption, PaginatedResponse, Payment } from '@/types/models';

type PackageOption = {
    id: number;
    name: string;
    price_cents: number;
    credits: number;
};

type GatewayInfo = {
    provider: string;
    mode: string;
    masked_secret_key: string | null;
    masked_webhook_secret: string | null;
};

type Filters = {
    search?: string;
    status?: string;
    organization_id?: string;
};

type Props = {
    payments: PaginatedResponse<Payment>;
    filters: Filters;
    organizations: OrganizationOption[];
    packages: PackageOption[];
    gateway: GatewayInfo;
};

const breadcrumbs: BreadcrumbItem[] = [
    {
        title: 'Payments',
        href: paymentsIndex().url,
    },
];

const formatCents = (cents: number): string =>
    `$${(cents / 100).toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    })}`;

export default function PaymentsIndex({
    payments,
    filters,
    organizations,
    packages,
    gateway,
}: Props) {
    const { can } = usePermission();
    const canManageGateway = can('gateway.manage');

    const [checkoutOpen, setCheckoutOpen] = useState(false);
    const [filterDrawerOpen, setFilterDrawerOpen] = useState(false);
    const [filterState, setFilterState] = useState<Filters>({
        search: filters.search ?? '',
        status: filters.status ?? '',
        organization_id: filters.organization_id ?? '',
    });

    const checkoutForm = useForm({
        organization_id: organizations[0]?.id ? String(organizations[0].id) : '',
        package_id: packages[0]?.id ? String(packages[0].id) : '',
    });

    const gatewayForm = useForm({
        mode: gateway.mode || 'test',
        secret_key: '',
        webhook_secret: '',
    });

    const applyFilters = (nextFilters: Filters) => {
        setFilterState(nextFilters);
        const query: Record<string, string> = {};
        Object.entries(nextFilters).forEach(([key, value]) => {
            if (value !== undefined && value !== '') {
                query[key] = value;
            }
        });
        router.get(paymentsIndex().url, query, {
            preserveState: true,
            replace: true,
        });
    };

    const resetFilters = () => {
        applyFilters({ search: '', status: '', organization_id: '' });
    };

    const handleCheckout = (e: React.FormEvent) => {
        e.preventDefault();
        checkoutForm.post(checkoutPayment().url);
    };

    const handleGatewaySubmit = (e: React.FormEvent) => {
        e.preventDefault();
        gatewayForm.put(updateGateway().url, {
            onSuccess: () => {
                gatewayForm.setData({
                    ...gatewayForm.data,
                    secret_key: '',
                    webhook_secret: '',
                });
            },
        });
    };

    const activeFilterCount = [filterState.status, filterState.organization_id].filter(
        (v) => v !== undefined && v !== '',
    ).length;

    return (
        <>
            <Head title="Payments" />

            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <h1 className="text-2xl font-semibold tracking-tight">Payments</h1>
                        <p className="text-sm text-muted-foreground">
                            Stripe Checkout purchases, credit fulfillment, and gateway configuration.
                        </p>
                    </div>

                    {canManageGateway && (
                        <Button onClick={() => setCheckoutOpen(true)}>
                            <CreditCard className="mr-2 size-4" />
                            Buy Package (Stripe)
                        </Button>
                    )}
                </div>

                {/* Gateway Settings Card */}
                <Card>
                    <CardHeader>
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                                <KeyRound className="size-4 text-muted-foreground" />
                                <CardTitle className="text-base">
                                    Stripe Gateway Settings
                                </CardTitle>
                            </div>
                            <Badge variant="outline" className="uppercase">
                                {gateway.mode} mode
                            </Badge>
                        </div>
                        <CardDescription>
                            Keys are stored encrypted and only displayed masked.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="mb-4 grid gap-4 text-sm md:grid-cols-2">
                            <div className="rounded-md border bg-muted/30 p-3">
                                <div className="text-xs text-muted-foreground">Secret Key</div>
                                <div className="mt-1 font-mono">
                                    {gateway.masked_secret_key ?? 'Not configured'}
                                </div>
                            </div>
                            <div className="rounded-md border bg-muted/30 p-3">
                                <div className="text-xs text-muted-foreground">Webhook Secret</div>
                                <div className="mt-1 font-mono">
                                    {gateway.masked_webhook_secret ?? 'Not configured'}
                                </div>
                            </div>
                        </div>

                        {canManageGateway && (
                            <form
                                onSubmit={handleGatewaySubmit}
                                className="grid gap-3 border-t pt-4 md:grid-cols-4"
                            >
                                <div className="space-y-1.5">
                                    <Label>Mode</Label>
                                    <Select
                                        value={gatewayForm.data.mode}
                                        onValueChange={(value) =>
                                            gatewayForm.setData('mode', value)
                                        }
                                    >
                                        <SelectTrigger>
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="test">Test</SelectItem>
                                            <SelectItem value="live">Live</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>

                                <div className="space-y-1.5">
                                    <Label htmlFor="gw-secret">New Secret Key</Label>
                                    <Input
                                        id="gw-secret"
                                        type="password"
                                        placeholder="sk_test_..."
                                        value={gatewayForm.data.secret_key}
                                        onChange={(e) =>
                                            gatewayForm.setData('secret_key', e.target.value)
                                        }
                                    />
                                    <InputError message={gatewayForm.errors.secret_key} />
                                </div>

                                <div className="space-y-1.5">
                                    <Label htmlFor="gw-webhook">New Webhook Secret</Label>
                                    <Input
                                        id="gw-webhook"
                                        type="password"
                                        placeholder="whsec_..."
                                        value={gatewayForm.data.webhook_secret}
                                        onChange={(e) =>
                                            gatewayForm.setData('webhook_secret', e.target.value)
                                        }
                                    />
                                    <InputError message={gatewayForm.errors.webhook_secret} />
                                </div>

                                <div className="flex items-end">
                                    <Button type="submit" disabled={gatewayForm.processing}>
                                        Save Keys
                                    </Button>
                                </div>
                            </form>
                        )}
                    </CardContent>
                </Card>

                {/* Search & Filter Trigger Bar */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="relative w-full max-w-sm">
                        <Search className="absolute top-2.5 left-2.5 size-4 text-muted-foreground" />
                        <Input
                            placeholder="Search organization or session ID..."
                            className="pl-8"
                            value={filterState.search ?? ''}
                            onChange={(e) =>
                                applyFilters({ ...filterState, search: e.target.value })
                            }
                        />
                    </div>

                    <div className="flex items-center gap-2">
                        {(activeFilterCount > 0 || (filterState.search ?? '') !== '') && (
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

                {/* Payments Table */}
                <div className="overflow-hidden rounded-lg border bg-card">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead className="border-b bg-muted/40 text-xs uppercase text-muted-foreground">
                                <tr>
                                    <th className="px-4 py-3">Organization</th>
                                    <th className="px-4 py-3">Package</th>
                                    <th className="px-4 py-3">Session ID</th>
                                    <th className="px-4 py-3 text-right">Amount</th>
                                    <th className="px-4 py-3 text-right">Credits</th>
                                    <th className="px-4 py-3">Status</th>
                                    <th className="px-4 py-3">Paid At</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y">
                                {payments.data.length === 0 ? (
                                    <tr>
                                        <td
                                            colSpan={7}
                                            className="px-4 py-12 text-center text-muted-foreground"
                                        >
                                            No payments found.
                                        </td>
                                    </tr>
                                ) : (
                                    payments.data.map((payment) => (
                                        <tr key={payment.id} className="hover:bg-muted/30">
                                            <td className="px-4 py-3 font-medium">
                                                {payment.organization_name ??
                                                    `#${payment.organization_id}`}
                                            </td>
                                            <td className="px-4 py-3">
                                                {payment.package_name ?? `#${payment.package_id}`}
                                            </td>
                                            <td className="px-4 py-3 font-mono text-xs text-muted-foreground">
                                                {payment.stripe_session_id}
                                            </td>
                                            <td className="px-4 py-3 text-right font-mono">
                                                {formatCents(payment.amount_cents)}
                                            </td>
                                            <td className="px-4 py-3 text-right font-mono">
                                                {payment.credits.toLocaleString()}
                                            </td>
                                            <td className="px-4 py-3">
                                                <Badge
                                                    variant={
                                                        payment.status === 'paid'
                                                            ? 'default'
                                                            : payment.status === 'failed'
                                                              ? 'destructive'
                                                              : 'secondary'
                                                    }
                                                >
                                                    {payment.status}
                                                </Badge>
                                            </td>
                                            <td className="px-4 py-3 text-xs text-muted-foreground">
                                                {payment.paid_at
                                                    ? new Date(payment.paid_at).toLocaleString()
                                                    : '—'}
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>

                    <Pagination meta={payments.meta} links={payments.links} />
                </div>
            </div>

            {/* Buy Package Checkout Drawer */}
            <Sheet open={checkoutOpen} onOpenChange={setCheckoutOpen}>
                <SheetContent className="overflow-y-auto sm:max-w-md">
                    <SheetHeader>
                        <SheetTitle>Buy Credit Package</SheetTitle>
                        <SheetDescription>
                            Redirect to Stripe Checkout (test mode) to purchase credits for an
                            organization.
                        </SheetDescription>
                    </SheetHeader>

                    <form onSubmit={handleCheckout} className="mt-6 space-y-4 px-4">
                        <div className="space-y-1.5">
                            <Label>Organization</Label>
                            <Select
                                value={checkoutForm.data.organization_id}
                                onValueChange={(value) =>
                                    checkoutForm.setData('organization_id', value)
                                }
                            >
                                <SelectTrigger>
                                    <SelectValue placeholder="Select organization" />
                                </SelectTrigger>
                                <SelectContent>
                                    {organizations.map((org) => (
                                        <SelectItem key={org.id} value={String(org.id)}>
                                            {org.name}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            <InputError message={checkoutForm.errors.organization_id} />
                        </div>

                        <div className="space-y-1.5">
                            <Label>Package</Label>
                            <Select
                                value={checkoutForm.data.package_id}
                                onValueChange={(value) =>
                                    checkoutForm.setData('package_id', value)
                                }
                            >
                                <SelectTrigger>
                                    <SelectValue placeholder="Select package" />
                                </SelectTrigger>
                                <SelectContent>
                                    {packages.map((pkg) => (
                                        <SelectItem key={pkg.id} value={String(pkg.id)}>
                                            {pkg.name} — {formatCents(pkg.price_cents)} (
                                            {pkg.credits.toLocaleString()} credits)
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            <InputError message={checkoutForm.errors.package_id} />
                        </div>

                        <SheetFooter className="pt-4">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setCheckoutOpen(false)}
                            >
                                Cancel
                            </Button>
                            <Button type="submit" disabled={checkoutForm.processing}>
                                Proceed to Stripe Checkout
                            </Button>
                        </SheetFooter>
                    </form>
                </SheetContent>
            </Sheet>

            {/* Filter Drawer */}
            <Sheet open={filterDrawerOpen} onOpenChange={setFilterDrawerOpen}>
                <SheetContent className="overflow-y-auto sm:max-w-sm">
                    <SheetHeader>
                        <SheetTitle>Filter Payments</SheetTitle>
                        <SheetDescription>
                            Filter payments by organization and status.
                        </SheetDescription>
                    </SheetHeader>

                    <div className="mt-6 space-y-4 px-4">
                        <div className="space-y-1.5">
                            <Label>Organization</Label>
                            <Select
                                value={filterState.organization_id || 'all'}
                                onValueChange={(value) =>
                                    setFilterState({
                                        ...filterState,
                                        organization_id: value === 'all' ? '' : value,
                                    })
                                }
                            >
                                <SelectTrigger className="w-full">
                                    <SelectValue placeholder="All organizations" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">All organizations</SelectItem>
                                    {organizations.map((org) => (
                                        <SelectItem key={org.id} value={String(org.id)}>
                                            {org.name}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="space-y-1.5">
                            <Label>Status</Label>
                            <Select
                                value={filterState.status || 'all'}
                                onValueChange={(value) =>
                                    setFilterState({
                                        ...filterState,
                                        status: value === 'all' ? '' : value,
                                    })
                                }
                            >
                                <SelectTrigger className="w-full">
                                    <SelectValue placeholder="All organizations" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">All statuses</SelectItem>
                                    <SelectItem value="pending">Pending</SelectItem>
                                    <SelectItem value="paid">Paid</SelectItem>
                                    <SelectItem value="failed">Failed</SelectItem>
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
                                applyFilters(filterState);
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

PaymentsIndex.layout = {
    breadcrumbs,
};
