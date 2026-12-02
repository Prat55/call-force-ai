import { Head, Link, router, useForm } from '@inertiajs/react';
import { Download, Eye, Pencil, Plus, Search, SlidersHorizontal, Trash2, X } from 'lucide-react';
import { useState } from 'react';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { DateRangePicker } from '@/components/date-range-picker';
import InputError from '@/components/input-error';
import { Pagination } from '@/components/pagination';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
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
    bulk as bulkOrganizations,
    destroy as destroyOrganization,
    exportMethod as exportOrganizations,
    index as organizationsIndex,
    show as showOrganization,
    store as storeOrganization,
    update as updateOrganization,
} from '@/routes/organizations';
import type { BreadcrumbItem } from '@/types';
import type { Organization, PaginatedResponse } from '@/types/models';

type Filters = {
    search?: string;
    status?: string;
    date_from?: string;
    date_to?: string;
    sms_enabled?: string;
    call_transfer_enabled?: string;
    caller_memory_enabled?: string;
    sort?: string;
    direction?: string;
};

type Props = {
    organizations: PaginatedResponse<Organization>;
    filters: Filters;
};

const breadcrumbs: BreadcrumbItem[] = [
    {
        title: 'Organizations',
        href: organizationsIndex().url,
    },
];

export default function OrganizationsIndex({ organizations, filters }: Props) {
    const { can } = usePermission();
    const canManage = can('organizations.manage');
    const canDelete = can('organizations.delete');
    const canExport = can('organizations.export');

    const [selectedIds, setSelectedIds] = useState<number[]>([]);
    const [drawerOpen, setDrawerOpen] = useState(false);
    const [filterDrawerOpen, setFilterDrawerOpen] = useState(false);
    const [editingOrg, setEditingOrg] = useState<Organization | null>(null);
    const [deletingOrg, setDeletingOrg] = useState<Organization | null>(null);
    const [confirmBulkDelete, setConfirmBulkDelete] = useState(false);

    const [filterState, setFilterState] = useState<Filters>({
        search: filters.search ?? '',
        status: filters.status ?? '',
        date_from: filters.date_from ?? '',
        date_to: filters.date_to ?? '',
        sms_enabled: filters.sms_enabled ?? '',
        call_transfer_enabled: filters.call_transfer_enabled ?? '',
        caller_memory_enabled: filters.caller_memory_enabled ?? '',
        sort: filters.sort ?? 'created_at',
        direction: filters.direction ?? 'desc',
    });

    const form = useForm({
        name: '',
        slug: '',
        email: '',
        status: 'active' as 'active' | 'inactive',
        sms_enabled: false,
        call_transfer_enabled: false,
        caller_memory_enabled: false,
        concurrency_limit: 3,
    });

    const applyFilters = (nextFilters: Filters) => {
        setFilterState(nextFilters);
        const query: Record<string, string> = {};
        Object.entries(nextFilters).forEach(([key, value]) => {
            if (value !== undefined && value !== '') {
                query[key] = value;
            }
        });
        router.get(organizationsIndex().url, query, {
            preserveState: true,
            replace: true,
        });
    };

    const resetFilters = () => {
        applyFilters({
            search: '',
            status: '',
            date_from: '',
            date_to: '',
            sms_enabled: '',
            call_transfer_enabled: '',
            caller_memory_enabled: '',
            sort: 'created_at',
            direction: 'desc',
        });
    };

    const openCreateDrawer = () => {
        setEditingOrg(null);
        form.reset();
        form.clearErrors();
        setDrawerOpen(true);
    };

    const openEditDrawer = (org: Organization) => {
        setEditingOrg(org);
        form.clearErrors();
        form.setData({
            name: org.name,
            slug: org.slug,
            email: org.email,
            status: org.status,
            sms_enabled: org.sms_enabled,
            call_transfer_enabled: org.call_transfer_enabled,
            caller_memory_enabled: org.caller_memory_enabled,
            concurrency_limit: org.concurrency_limit,
        });
        setDrawerOpen(true);
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (editingOrg) {
            form.put(updateOrganization(editingOrg.id).url, {
                onSuccess: () => setDrawerOpen(false),
            });
        } else {
            form.post(storeOrganization().url, {
                onSuccess: () => {
                    setDrawerOpen(false);
                    form.reset();
                },
            });
        }
    };

    const toggleSelectAll = (checked: boolean) => {
        if (checked) {
            setSelectedIds(organizations.data.map((org) => org.id));
        } else {
            setSelectedIds([]);
        }
    };

    const toggleSelectOne = (id: number, checked: boolean) => {
        setSelectedIds((prev) =>
            checked ? [...prev, id] : prev.filter((item) => item !== id),
        );
    };

    const handleBulk = (action: 'activate' | 'deactivate' | 'delete') => {
        if (selectedIds.length === 0) {
            return;
        }
        router.post(
            bulkOrganizations().url,
            { action, ids: selectedIds },
            {
                preserveScroll: true,
                onSuccess: () => setSelectedIds([]),
            },
        );
    };

    const exportUrl = () => {
        const params = new URLSearchParams();
        Object.entries(filterState).forEach(([key, value]) => {
            if (value) {
                params.set(key, value);
            }
        });
        const qs = params.toString();
        return qs ? `${exportOrganizations().url}?${qs}` : exportOrganizations().url;
    };

    const activeFilterCount = [
        filterState.status,
        filterState.date_from,
        filterState.date_to,
        filterState.sms_enabled,
        filterState.call_transfer_enabled,
        filterState.caller_memory_enabled,
    ].filter((v) => v !== undefined && v !== '').length;

    const allSelected =
        organizations.data.length > 0 &&
        selectedIds.length === organizations.data.length;

    return (
        <>
            <Head title="Organizations" />

            <div className="flex flex-1 flex-col gap-4 p-4 md:p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <h1 className="text-2xl font-semibold tracking-tight">
                            Organizations
                        </h1>
                        <p className="text-sm text-muted-foreground">
                            Manage tenant organizations, feature flags, and concurrency limits.
                        </p>
                    </div>

                    <div className="flex items-center gap-2">
                        {canExport && (
                            <Button variant="outline" asChild>
                                <a href={exportUrl()}>
                                    <Download className="mr-2 size-4" />
                                    Export CSV
                                </a>
                            </Button>
                        )}
                        {canManage && (
                            <Button onClick={openCreateDrawer}>
                                <Plus className="mr-2 size-4" />
                                New Organization
                            </Button>
                        )}
                    </div>
                </div>

                {/* Search & Filter Trigger Bar */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="relative w-full max-w-sm">
                        <Search className="absolute top-2.5 left-2.5 size-4 text-muted-foreground" />
                        <Input
                            placeholder="Search name, slug, or email..."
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
                                <Badge variant="secondary" className="ml-2 px-1.5 py-0 text-xs">
                                    {activeFilterCount}
                                </Badge>
                            )}
                        </Button>
                    </div>
                </div>

                {/* Bulk Action Bar */}
                {selectedIds.length > 0 && (canManage || canDelete) && (
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-muted/50 px-4 py-2 text-sm">
                        <span className="font-medium">
                            {selectedIds.length} organization(s) selected
                        </span>
                        <div className="flex items-center gap-2">
                            {canManage && (
                                <>
                                    <Button
                                        size="sm"
                                        variant="outline"
                                        onClick={() => handleBulk('activate')}
                                    >
                                        Activate
                                    </Button>
                                    <Button
                                        size="sm"
                                        variant="outline"
                                        onClick={() => handleBulk('deactivate')}
                                    >
                                        Deactivate
                                    </Button>
                                </>
                            )}
                            {canDelete && (
                                <Button
                                    size="sm"
                                    variant="destructive"
                                    onClick={() => setConfirmBulkDelete(true)}
                                >
                                    Delete
                                </Button>
                            )}
                        </div>
                    </div>
                )}

                {/* Table */}
                <div className="overflow-hidden rounded-lg border bg-card">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead className="border-b bg-muted/40 text-xs uppercase text-muted-foreground">
                                <tr>
                                    {(canManage || canDelete) && (
                                        <th className="w-10 px-4 py-3">
                                            <Checkbox
                                                checked={allSelected}
                                                onCheckedChange={(checked) =>
                                                    toggleSelectAll(checked === true)
                                                }
                                                aria-label="Select all"
                                            />
                                        </th>
                                    )}
                                    <th className="px-4 py-3">Organization</th>
                                    <th className="px-4 py-3">Status</th>
                                    <th className="px-4 py-3">Features</th>
                                    <th className="px-4 py-3">Concurrency</th>
                                    <th className="px-4 py-3 text-right">Wallet Credits</th>
                                    <th className="px-4 py-3 text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y">
                                {organizations.data.length === 0 ? (
                                    <tr>
                                        <td
                                            colSpan={canManage || canDelete ? 7 : 6}
                                            className="px-4 py-12 text-center text-muted-foreground"
                                        >
                                            No organizations match your current filters.
                                        </td>
                                    </tr>
                                ) : (
                                    organizations.data.map((org) => (
                                        <tr key={org.id} className="hover:bg-muted/30">
                                            {(canManage || canDelete) && (
                                                <td className="px-4 py-3">
                                                    <Checkbox
                                                        checked={selectedIds.includes(org.id)}
                                                        onCheckedChange={(checked) =>
                                                            toggleSelectOne(
                                                                org.id,
                                                                checked === true,
                                                            )
                                                        }
                                                        aria-label={`Select ${org.name}`}
                                                    />
                                                </td>
                                            )}
                                            <td className="px-4 py-3">
                                                <Link
                                                    href={showOrganization(org.id).url}
                                                    className="font-medium text-foreground hover:underline"
                                                >
                                                    {org.name}
                                                </Link>
                                                <div className="text-xs text-muted-foreground">
                                                    {org.email} · {org.slug}
                                                </div>
                                            </td>
                                            <td className="px-4 py-3">
                                                <Badge
                                                    variant={
                                                        org.status === 'active'
                                                            ? 'default'
                                                            : 'secondary'
                                                    }
                                                >
                                                    {org.status}
                                                </Badge>
                                            </td>
                                            <td className="px-4 py-3">
                                                <div className="flex flex-wrap gap-1">
                                                    {org.sms_enabled && (
                                                        <Badge variant="outline">SMS</Badge>
                                                    )}
                                                    {org.call_transfer_enabled && (
                                                        <Badge variant="outline">Transfer</Badge>
                                                    )}
                                                    {org.caller_memory_enabled && (
                                                        <Badge variant="outline">Memory</Badge>
                                                    )}
                                                    {!org.sms_enabled &&
                                                        !org.call_transfer_enabled &&
                                                        !org.caller_memory_enabled && (
                                                            <span className="text-xs text-muted-foreground">
                                                                None
                                                            </span>
                                                        )}
                                                </div>
                                            </td>
                                            <td className="px-4 py-3">
                                                {org.concurrency_limit}
                                            </td>
                                            <td className="px-4 py-3 text-right font-mono">
                                                {(org.wallet_balance_credits ?? 0).toLocaleString()}
                                            </td>
                                            <td className="px-4 py-3 text-right">
                                                <div className="flex items-center justify-end gap-1">
                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        asChild
                                                        title="View details"
                                                    >
                                                        <Link href={showOrganization(org.id).url}>
                                                            <Eye className="size-4" />
                                                        </Link>
                                                    </Button>
                                                    {canManage && (
                                                        <Button
                                                            variant="ghost"
                                                            size="icon"
                                                            onClick={() => openEditDrawer(org)}
                                                            title="Edit organization"
                                                        >
                                                            <Pencil className="size-4" />
                                                        </Button>
                                                    )}
                                                    {canDelete && (
                                                        <Button
                                                            variant="ghost"
                                                            size="icon"
                                                            title="Delete organization"
                                                            onClick={() => setDeletingOrg(org)}
                                                        >
                                                            <Trash2 className="size-4 text-destructive" />
                                                        </Button>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>

                    <Pagination meta={organizations.meta} links={organizations.links} />
                </div>
            </div>

            {/* Create / Edit Drawer */}
            <Sheet open={drawerOpen} onOpenChange={setDrawerOpen}>
                <SheetContent className="overflow-y-auto sm:max-w-md">
                    <SheetHeader>
                        <SheetTitle>
                            {editingOrg ? 'Edit Organization' : 'New Organization'}
                        </SheetTitle>
                        <SheetDescription>
                            {editingOrg
                                ? 'Update organization profile, feature flags, and concurrency.'
                                : 'Create a new tenant organization with an initialized credit wallet.'}
                        </SheetDescription>
                    </SheetHeader>

                    <form onSubmit={handleSubmit} className="mt-6 space-y-4 px-4">
                        <div className="space-y-1.5">
                            <Label htmlFor="org-name">Name</Label>
                            <Input
                                id="org-name"
                                value={form.data.name}
                                onChange={(e) => form.setData('name', e.target.value)}
                                required
                            />
                            <InputError message={form.errors.name} />
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="org-slug">
                                Slug {editingOrg ? '' : '(optional, auto-generated)'}
                            </Label>
                            <Input
                                id="org-slug"
                                value={form.data.slug}
                                onChange={(e) => form.setData('slug', e.target.value)}
                                required={Boolean(editingOrg)}
                            />
                            <InputError message={form.errors.slug} />
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="org-email">Email</Label>
                            <Input
                                id="org-email"
                                type="email"
                                value={form.data.email}
                                onChange={(e) => form.setData('email', e.target.value)}
                                required
                            />
                            <InputError message={form.errors.email} />
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                            <div className="space-y-1.5">
                                <Label htmlFor="org-status">Status</Label>
                                <Select
                                    value={form.data.status}
                                    onValueChange={(value) =>
                                        form.setData(
                                            'status',
                                            value as 'active' | 'inactive',
                                        )
                                    }
                                >
                                    <SelectTrigger id="org-status">
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="active">Active</SelectItem>
                                        <SelectItem value="inactive">Inactive</SelectItem>
                                    </SelectContent>
                                </Select>
                                <InputError message={form.errors.status} />
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="org-concurrency">Concurrency Limit</Label>
                                <Input
                                    id="org-concurrency"
                                    type="number"
                                    min={1}
                                    max={100}
                                    value={form.data.concurrency_limit}
                                    onChange={(e) =>
                                        form.setData(
                                            'concurrency_limit',
                                            Number(e.target.value),
                                        )
                                    }
                                    required
                                />
                                <InputError message={form.errors.concurrency_limit} />
                            </div>
                        </div>

                        <div className="space-y-2.5 pt-2">
                            <Label>Feature Flags</Label>
                            <label className="flex items-center gap-2 text-sm">
                                <Checkbox
                                    checked={form.data.sms_enabled}
                                    onCheckedChange={(checked) =>
                                        form.setData('sms_enabled', checked === true)
                                    }
                                />
                                SMS Enabled
                            </label>
                            <label className="flex items-center gap-2 text-sm">
                                <Checkbox
                                    checked={form.data.call_transfer_enabled}
                                    onCheckedChange={(checked) =>
                                        form.setData(
                                            'call_transfer_enabled',
                                            checked === true,
                                        )
                                    }
                                />
                                Call Transfer Enabled
                            </label>
                            <label className="flex items-center gap-2 text-sm">
                                <Checkbox
                                    checked={form.data.caller_memory_enabled}
                                    onCheckedChange={(checked) =>
                                        form.setData(
                                            'caller_memory_enabled',
                                            checked === true,
                                        )
                                    }
                                />
                                Caller Memory Enabled
                            </label>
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
                                {editingOrg ? 'Save Changes' : 'Create Organization'}
                            </Button>
                        </SheetFooter>
                    </form>
                </SheetContent>
            </Sheet>

            {/* Filter Drawer */}
            <Sheet open={filterDrawerOpen} onOpenChange={setFilterDrawerOpen}>
                <SheetContent className="overflow-y-auto sm:max-w-sm">
                    <SheetHeader>
                        <SheetTitle>Filter Organizations</SheetTitle>
                        <SheetDescription>
                            Narrow down organizations by status, date range, feature flags, and sort order.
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

                        <div className="space-y-1.5">
                            <Label>Created Date Range</Label>
                            <DateRangePicker
                                from={filterState.date_from}
                                to={filterState.date_to}
                                onChange={({ from, to }) =>
                                    setFilterState({
                                        ...filterState,
                                        date_from: from,
                                        date_to: to,
                                    })
                                }
                            />
                        </div>

                        <div className="space-y-1.5">
                            <Label>SMS Enabled</Label>
                            <Select
                                value={filterState.sms_enabled || 'all'}
                                onValueChange={(value) =>
                                    setFilterState({
                                        ...filterState,
                                        sms_enabled: value === 'all' ? '' : value,
                                    })
                                }
                            >
                                <SelectTrigger>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">Any</SelectItem>
                                    <SelectItem value="true">Enabled</SelectItem>
                                    <SelectItem value="false">Disabled</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="space-y-1.5">
                            <Label>Call Transfer Enabled</Label>
                            <Select
                                value={filterState.call_transfer_enabled || 'all'}
                                onValueChange={(value) =>
                                    setFilterState({
                                        ...filterState,
                                        call_transfer_enabled: value === 'all' ? '' : value,
                                    })
                                }
                            >
                                <SelectTrigger>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">Any</SelectItem>
                                    <SelectItem value="true">Enabled</SelectItem>
                                    <SelectItem value="false">Disabled</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="space-y-1.5">
                            <Label>Caller Memory Enabled</Label>
                            <Select
                                value={filterState.caller_memory_enabled || 'all'}
                                onValueChange={(value) =>
                                    setFilterState({
                                        ...filterState,
                                        caller_memory_enabled: value === 'all' ? '' : value,
                                    })
                                }
                            >
                                <SelectTrigger>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">Any</SelectItem>
                                    <SelectItem value="true">Enabled</SelectItem>
                                    <SelectItem value="false">Disabled</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                            <div className="space-y-1.5">
                                <Label>Sort By</Label>
                                <Select
                                    value={filterState.sort || 'created_at'}
                                    onValueChange={(value) =>
                                        setFilterState({ ...filterState, sort: value })
                                    }
                                >
                                    <SelectTrigger className="w-full">
                                        <SelectValue placeholder="Created At" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="created_at">Created At</SelectItem>
                                        <SelectItem value="name">Name</SelectItem>
                                        <SelectItem value="status">Status</SelectItem>
                                        <SelectItem value="concurrency_limit">Concurrency</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-1.5">
                                <Label>Direction</Label>
                                <Select
                                    value={filterState.direction || 'desc'}
                                    onValueChange={(value) =>
                                        setFilterState({ ...filterState, direction: value })
                                    }
                                >
                                    <SelectTrigger className="w-full">
                                        <SelectValue placeholder="Created At" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="desc">Descending</SelectItem>
                                        <SelectItem value="asc">Ascending</SelectItem>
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
                open={deletingOrg !== null}
                onOpenChange={(open) => {
                    if (!open) {
                        setDeletingOrg(null);
                    }
                }}
                title="Delete organization?"
                description={`This will soft-delete "${deletingOrg?.name ?? ''}". Existing call records remain preserved.`}
                onConfirm={() => {
                    if (deletingOrg) {
                        router.delete(destroyOrganization(deletingOrg.id).url, {
                            preserveScroll: true,
                        });
                    }
                }}
            />

            <ConfirmDialog
                open={confirmBulkDelete}
                onOpenChange={setConfirmBulkDelete}
                title={`Delete ${selectedIds.length} organization(s)?`}
                description="Selected organizations will be soft-deleted. This action can only be reversed by a database administrator."
                confirmLabel="Delete Selected"
                onConfirm={() => handleBulk('delete')}
            />
        </>
    );
}

OrganizationsIndex.layout = {
    breadcrumbs,
};
