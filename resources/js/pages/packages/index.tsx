import { Head, router, useForm } from '@inertiajs/react';
import { Pencil, Plus, Search, SlidersHorizontal, Trash2, X } from 'lucide-react';
import { useState } from 'react';
import { ConfirmDialog } from '@/components/confirm-dialog';
import InputError from '@/components/input-error';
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
import {
    destroy as destroyPackage,
    index as packagesIndex,
    store as storePackage,
    update as updatePackage,
} from '@/routes/packages';
import type { BreadcrumbItem } from '@/types';
import type { PackageItem, PaginatedResponse, Payment } from '@/types/models';

type Filters = {
    search?: string;
    status?: string;
    sort?: string;
    direction?: string;
    tab?: string;
};

type Props = {
    packages: PaginatedResponse<PackageItem>;
    purchases: PaginatedResponse<Payment> | null;
    filters: Filters;
};

const breadcrumbs: BreadcrumbItem[] = [
    {
        title: 'Packages',
        href: packagesIndex().url,
    },
];

const formatCents = (cents: number): string =>
    `$${(cents / 100).toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    })}`;

export default function PackagesIndex({ packages, purchases, filters }: Props) {
    const { can } = usePermission();
    const canManage = can('packages.manage');
    const canViewPurchases = can('payments.view') && purchases !== null;

    const [activeTab, setActiveTab] = useState<'packages' | 'purchases'>(
        filters.tab === 'purchases' && canViewPurchases ? 'purchases' : 'packages',
    );
    const [drawerOpen, setDrawerOpen] = useState(false);
    const [filterDrawerOpen, setFilterDrawerOpen] = useState(false);
    const [editingPkg, setEditingPkg] = useState<PackageItem | null>(null);
    const [deletingPkg, setDeletingPkg] = useState<PackageItem | null>(null);

    const [filterState, setFilterState] = useState<Filters>({
        search: filters.search ?? '',
        status: filters.status ?? '',
        sort: filters.sort ?? 'price_cents',
        direction: filters.direction ?? 'asc',
    });

    const form = useForm({
        name: '',
        price_cents: 4900,
        credits: 2500,
        status: 'active' as 'active' | 'inactive',
    });

    const applyFilters = (nextFilters: Filters) => {
        setFilterState(nextFilters);
        const query: Record<string, string> = {};
        Object.entries(nextFilters).forEach(([key, value]) => {
            if (value !== undefined && value !== '') {
                query[key] = value;
            }
        });
        router.get(packagesIndex().url, query, {
            preserveState: true,
            replace: true,
        });
    };

    const resetFilters = () => {
        applyFilters({
            search: '',
            status: '',
            sort: 'price_cents',
            direction: 'asc',
        });
    };

    const openCreateDrawer = () => {
        setEditingPkg(null);
        form.reset();
        form.clearErrors();
        setDrawerOpen(true);
    };

    const openEditDrawer = (pkg: PackageItem) => {
        setEditingPkg(pkg);
        form.clearErrors();
        form.setData({
            name: pkg.name,
            price_cents: pkg.price_cents,
            credits: pkg.credits,
            status: pkg.status,
        });
        setDrawerOpen(true);
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (editingPkg) {
            form.put(updatePackage(editingPkg.id).url, {
                onSuccess: () => setDrawerOpen(false),
            });
        } else {
            form.post(storePackage().url, {
                onSuccess: () => {
                    setDrawerOpen(false);
                    form.reset();
                },
            });
        }
    };

    const activeFilterCount = [filterState.status].filter(
        (v) => v !== undefined && v !== '',
    ).length;

    return (
        <>
            <Head title="Packages" />

            <div className="flex flex-1 flex-col gap-4 p-4 md:p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <h1 className="text-2xl font-semibold tracking-tight">Packages</h1>
                        <p className="text-sm text-muted-foreground">
                            Manage credit packages and review package purchase history.
                        </p>
                    </div>

                    {canManage && activeTab === 'packages' && (
                        <Button onClick={openCreateDrawer}>
                            <Plus className="mr-2 size-4" />
                            New Package
                        </Button>
                    )}
                </div>

                {/* Tabs */}
                {canViewPurchases && (
                    <div className="flex items-center gap-2 border-b pb-2">
                        <Button
                            variant={activeTab === 'packages' ? 'default' : 'ghost'}
                            size="sm"
                            onClick={() => setActiveTab('packages')}
                        >
                            Packages
                        </Button>
                        <Button
                            variant={activeTab === 'purchases' ? 'default' : 'ghost'}
                            size="sm"
                            onClick={() => setActiveTab('purchases')}
                        >
                            Purchase History
                        </Button>
                    </div>
                )}

                {activeTab === 'packages' ? (
                    <>
                        {/* Search & Filter Trigger Bar */}
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <div className="relative w-full max-w-sm">
                                <Search className="absolute top-2.5 left-2.5 size-4 text-muted-foreground" />
                                <Input
                                    placeholder="Search package name..."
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
                                <Button
                                    variant="outline"
                                    onClick={() => setFilterDrawerOpen(true)}
                                >
                                    <SlidersHorizontal className="mr-2 size-4" />
                                    Filters
                                    {activeFilterCount > 0 && (
                                        <Badge
                                            variant="secondary"
                                            className="ml-2 px-1.5 py-0 text-xs"
                                        >
                                            {activeFilterCount}
                                        </Badge>
                                    )}
                                </Button>
                            </div>
                        </div>

                        {/* Packages Table */}
                        <div className="overflow-hidden rounded-lg border bg-card">
                            <div className="overflow-x-auto">
                                <table className="w-full text-left text-sm">
                                    <thead className="border-b bg-muted/40 text-xs uppercase text-muted-foreground">
                                        <tr>
                                            <th className="px-4 py-3">Package</th>
                                            <th className="px-4 py-3 text-right">Price</th>
                                            <th className="px-4 py-3 text-right">Credits</th>
                                            <th className="px-4 py-3 text-right">Purchases</th>
                                            <th className="px-4 py-3">Status</th>
                                            {canManage && (
                                                <th className="px-4 py-3 text-right">Actions</th>
                                            )}
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y">
                                        {packages.data.length === 0 ? (
                                            <tr>
                                                <td
                                                    colSpan={canManage ? 6 : 5}
                                                    className="px-4 py-12 text-center text-muted-foreground"
                                                >
                                                    No packages found.
                                                </td>
                                            </tr>
                                        ) : (
                                            packages.data.map((pkg) => (
                                                <tr key={pkg.id} className="hover:bg-muted/30">
                                                    <td className="px-4 py-3 font-medium">
                                                        {pkg.name}
                                                    </td>
                                                    <td className="px-4 py-3 text-right font-mono">
                                                        {formatCents(pkg.price_cents)}
                                                    </td>
                                                    <td className="px-4 py-3 text-right font-mono">
                                                        {pkg.credits.toLocaleString()}
                                                    </td>
                                                    <td className="px-4 py-3 text-right font-mono">
                                                        {(pkg.payments_count ?? 0).toLocaleString()}
                                                    </td>
                                                    <td className="px-4 py-3">
                                                        <Badge
                                                            variant={
                                                                pkg.status === 'active'
                                                                    ? 'default'
                                                                    : 'secondary'
                                                            }
                                                        >
                                                            {pkg.status}
                                                        </Badge>
                                                    </td>
                                                    {canManage && (
                                                        <td className="px-4 py-3 text-right">
                                                            <div className="flex items-center justify-end gap-1">
                                                                <Button
                                                                    variant="ghost"
                                                                    size="icon"
                                                                    onClick={() =>
                                                                        openEditDrawer(pkg)
                                                                    }
                                                                    title="Edit package"
                                                                >
                                                                    <Pencil className="size-4" />
                                                                </Button>
                                                                <Button
                                                                    variant="ghost"
                                                                    size="icon"
                                                                    title="Delete package"
                                                                    onClick={() =>
                                                                        setDeletingPkg(pkg)
                                                                    }
                                                                >
                                                                    <Trash2 className="size-4 text-destructive" />
                                                                </Button>
                                                            </div>
                                                        </td>
                                                    )}
                                                </tr>
                                            ))
                                        )}
                                    </tbody>
                                </table>
                            </div>

                            <Pagination meta={packages.meta} links={packages.links} />
                        </div>
                    </>
                ) : (
                    purchases && (
                        <div className="overflow-hidden rounded-lg border bg-card">
                            <div className="overflow-x-auto">
                                <table className="w-full text-left text-sm">
                                    <thead className="border-b bg-muted/40 text-xs uppercase text-muted-foreground">
                                        <tr>
                                            <th className="px-4 py-3">Organization</th>
                                            <th className="px-4 py-3">Package</th>
                                            <th className="px-4 py-3 text-right">Amount</th>
                                            <th className="px-4 py-3 text-right">Credits</th>
                                            <th className="px-4 py-3">Status</th>
                                            <th className="px-4 py-3">Paid At</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y">
                                        {purchases.data.length === 0 ? (
                                            <tr>
                                                <td
                                                    colSpan={6}
                                                    className="px-4 py-12 text-center text-muted-foreground"
                                                >
                                                    No package purchases recorded yet.
                                                </td>
                                            </tr>
                                        ) : (
                                            purchases.data.map((payment) => (
                                                <tr key={payment.id} className="hover:bg-muted/30">
                                                    <td className="px-4 py-3 font-medium">
                                                        {payment.organization_name ??
                                                            `#${payment.organization_id}`}
                                                    </td>
                                                    <td className="px-4 py-3">
                                                        {payment.package_name ??
                                                            `#${payment.package_id}`}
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
                                                            ? new Date(
                                                                  payment.paid_at,
                                                              ).toLocaleString()
                                                            : '—'}
                                                    </td>
                                                </tr>
                                            ))
                                        )}
                                    </tbody>
                                </table>
                            </div>

                            <Pagination meta={purchases.meta} links={purchases.links} />
                        </div>
                    )
                )}
            </div>

            {/* Create / Edit Package Drawer */}
            <Sheet open={drawerOpen} onOpenChange={setDrawerOpen}>
                <SheetContent className="overflow-y-auto sm:max-w-md">
                    <SheetHeader>
                        <SheetTitle>{editingPkg ? 'Edit Package' : 'New Package'}</SheetTitle>
                        <SheetDescription>
                            Prices are stored in integer cents to prevent rounding errors.
                        </SheetDescription>
                    </SheetHeader>

                    <form onSubmit={handleSubmit} className="mt-6 space-y-4 px-4">
                        <div className="space-y-1.5">
                            <Label htmlFor="pkg-name">Package Name</Label>
                            <Input
                                id="pkg-name"
                                value={form.data.name}
                                onChange={(e) => form.setData('name', e.target.value)}
                                required
                            />
                            <InputError message={form.errors.name} />
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="pkg-price">
                                Price (cents) — {formatCents(form.data.price_cents || 0)}
                            </Label>
                            <Input
                                id="pkg-price"
                                type="number"
                                min={100}
                                value={form.data.price_cents}
                                onChange={(e) =>
                                    form.setData('price_cents', Number(e.target.value))
                                }
                                required
                            />
                            <InputError message={form.errors.price_cents} />
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="pkg-credits">Credits</Label>
                            <Input
                                id="pkg-credits"
                                type="number"
                                min={1}
                                value={form.data.credits}
                                onChange={(e) => form.setData('credits', Number(e.target.value))}
                                required
                            />
                            <InputError message={form.errors.credits} />
                        </div>

                        <div className="space-y-1.5">
                            <Label>Status</Label>
                            <Select
                                value={form.data.status}
                                onValueChange={(value) =>
                                    form.setData('status', value as 'active' | 'inactive')
                                }
                            >
                                <SelectTrigger>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="active">Active</SelectItem>
                                    <SelectItem value="inactive">Inactive</SelectItem>
                                </SelectContent>
                            </Select>
                            <InputError message={form.errors.status} />
                        </div>

                        <SheetFooter className="pt-4">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setDrawerOpen(false)}
                            >
                                Cancel
                            </Button>
                            <Button type="submit" disabled={form.processing}>
                                {editingPkg ? 'Save Changes' : 'Create Package'}
                            </Button>
                        </SheetFooter>
                    </form>
                </SheetContent>
            </Sheet>

            {/* Filter Drawer */}
            <Sheet open={filterDrawerOpen} onOpenChange={setFilterDrawerOpen}>
                <SheetContent className="overflow-y-auto sm:max-w-sm">
                    <SheetHeader>
                        <SheetTitle>Filter Packages</SheetTitle>
                        <SheetDescription>
                            Filter packages by status and sort order.
                        </SheetDescription>
                    </SheetHeader>

                    <div className="mt-6 space-y-4 px-4">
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
                                    <SelectValue placeholder="All statuses" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">All statuses</SelectItem>
                                    <SelectItem value="active">Active</SelectItem>
                                    <SelectItem value="inactive">Inactive</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                            <div className="space-y-1.5">
                                <Label>Sort By</Label>
                                <Select
                                    value={filterState.sort || 'price_cents'}
                                    onValueChange={(value) =>
                                        setFilterState({ ...filterState, sort: value })
                                    }
                                >
                                    <SelectTrigger className="w-full">
                                        <SelectValue placeholder="Price" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="price_cents">Price</SelectItem>
                                        <SelectItem value="credits">Credits</SelectItem>
                                        <SelectItem value="name">Name</SelectItem>
                                        <SelectItem value="created_at">Created At</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-1.5">
                                <Label>Direction</Label>
                                <Select
                                    value={filterState.direction || 'asc'}
                                    onValueChange={(value) =>
                                        setFilterState({ ...filterState, direction: value })
                                    }
                                >
                                    <SelectTrigger className="w-full">
                                        <SelectValue placeholder="Ascending" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="asc">Ascending</SelectItem>
                                        <SelectItem value="desc">Descending</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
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

            <ConfirmDialog
                open={deletingPkg !== null}
                onOpenChange={(open) => {
                    if (!open) {
                        setDeletingPkg(null);
                    }
                }}
                title="Delete package?"
                description={`Are you sure you want to delete "${deletingPkg?.name ?? ''}"? Packages with existing payments cannot be deleted.`}
                onConfirm={() => {
                    if (deletingPkg) {
                        router.delete(destroyPackage(deletingPkg.id).url, {
                            preserveScroll: true,
                        });
                    }
                }}
            />
        </>
    );
}

PackagesIndex.layout = {
    breadcrumbs,
};
