import { Head, Link, router, useForm } from '@inertiajs/react';
import { Eye, Plus, Search, SlidersHorizontal, Upload, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import InputError from '@/components/input-error';
import { OrganizationCombobox } from '@/components/organization-combobox';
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
    index as campaignsIndex,
    preview as previewCampaignContacts,
    show as showCampaign,
    store as storeCampaign,
} from '@/routes/campaigns';
import type { BreadcrumbItem } from '@/types';
import type {
    Campaign,
    CampaignStatus,
    OrganizationOption,
    PaginatedResponse,
} from '@/types/models';

type AgentOption = {
    id: number;
    organization_id: number;
    name: string;
    phone_number: string;
};

type Filters = {
    search?: string;
    organization_id?: string;
    agent_id?: string;
    status?: string;
    date_from?: string;
    date_to?: string;
};

type PreviewSummary = {
    accepted_count: number;
    invalid: Array<{ row: number; phone: string; reason: string }>;
    duplicates_count: number;
    blocked: Array<{ row: number; phone: string }>;
};

type Props = {
    campaigns: PaginatedResponse<Campaign>;
    filters: Filters;
    organizations: OrganizationOption[];
    agents: AgentOption[];
};

const breadcrumbs: BreadcrumbItem[] = [
    {
        title: 'Campaigns',
        href: campaignsIndex().url,
    },
];

const statusVariant = (
    status: CampaignStatus,
): 'default' | 'secondary' | 'destructive' | 'outline' => {
    switch (status) {
        case 'running':
        case 'completed':
            return 'default';
        case 'stopped':
            return 'destructive';
        case 'paused':
        case 'queued':
            return 'secondary';
        default:
            return 'outline';
    }
};

export default function CampaignsIndex({
    campaigns,
    filters,
    organizations,
    agents,
}: Props) {
    const { can } = usePermission();
    const canManage = can('campaigns.manage');

    const [createOpen, setCreateOpen] = useState(false);
    const [filterDrawerOpen, setFilterDrawerOpen] = useState(false);
    const [preview, setPreview] = useState<PreviewSummary | null>(null);
    const [previewError, setPreviewError] = useState<string | null>(null);

    const [filterState, setFilterState] = useState<Filters>({
        search: filters.search ?? '',
        organization_id: filters.organization_id ?? '',
        agent_id: filters.agent_id ?? '',
        status: filters.status ?? '',
        date_from: filters.date_from ?? '',
        date_to: filters.date_to ?? '',
    });

    const form = useForm<{
        organization_id: string;
        agent_id: string;
        name: string;
        from_number: string;
        contacts_file: File | null;
        start_immediately: boolean;
    }>({
        organization_id: organizations[0]?.id ? String(organizations[0].id) : '',
        agent_id: '',
        name: '',
        from_number: '',
        contacts_file: null,
        start_immediately: false,
    });

    const orgAgents = useMemo(
        () =>
            agents.filter(
                (a) => String(a.organization_id) === form.data.organization_id,
            ),
        [agents, form.data.organization_id],
    );

    const applyFilters = (nextFilters: Filters) => {
        setFilterState(nextFilters);
        const query: Record<string, string> = {};
        Object.entries(nextFilters).forEach(([key, value]) => {
            if (value !== undefined && value !== '') {
                query[key] = value;
            }
        });
        router.get(campaignsIndex().url, query, {
            preserveState: true,
            replace: true,
        });
    };

    const resetFilters = () => {
        applyFilters({
            search: '',
            organization_id: '',
            agent_id: '',
            status: '',
            date_from: '',
            date_to: '',
        });
    };

    const handleFileChange = async (file: File | null) => {
        form.setData('contacts_file', file);
        setPreview(null);
        setPreviewError(null);

        if (!file || !form.data.organization_id) {
            return;
        }

        const body = new FormData();
        body.append('organization_id', form.data.organization_id);
        body.append('contacts_file', file);

        const csrfToken =
            document
                .querySelector('meta[name="csrf-token"]')
                ?.getAttribute('content') ?? '';

        try {
            const res = await fetch(previewCampaignContacts().url, {
                method: 'POST',
                headers: {
                    'X-CSRF-TOKEN': csrfToken,
                    Accept: 'application/json',
                },
                body,
            });
            if (!res.ok) {
                setPreviewError('Could not validate uploaded file.');
                return;
            }
            const data = (await res.json()) as PreviewSummary;
            setPreview(data);
        } catch {
            setPreviewError('Failed to preview file.');
        }
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        form.post(storeCampaign().url, {
            forceFormData: true,
            onSuccess: () => {
                setCreateOpen(false);
                setPreview(null);
                form.reset();
            },
        });
    };

    const activeFilterCount = [
        filterState.organization_id,
        filterState.agent_id,
        filterState.status,
        filterState.date_from,
        filterState.date_to,
    ].filter((v) => v !== undefined && v !== '').length;

    return (
        <>
            <Head title="Campaigns" />

            <div className="flex flex-1 flex-col gap-4 p-4 md:p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <h1 className="text-2xl font-semibold tracking-tight">Campaigns</h1>
                        <p className="text-sm text-muted-foreground">
                            Upload outbound contact lists, validate E.164 numbers, and manage live
                            dialing.
                        </p>
                    </div>

                    {canManage && (
                        <Button
                            onClick={() => {
                                form.reset();
                                form.clearErrors();
                                setPreview(null);
                                setCreateOpen(true);
                            }}
                        >
                            <Plus className="mr-2 size-4" />
                            New Campaign
                        </Button>
                    )}
                </div>

                {/* Search & Filter Trigger Bar */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="relative w-full max-w-sm">
                        <Search className="absolute top-2.5 left-2.5 size-4 text-muted-foreground" />
                        <Input
                            placeholder="Search campaign name..."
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

                {/* Table */}
                <div className="overflow-hidden rounded-lg border bg-card">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead className="border-b bg-muted/40 text-xs uppercase text-muted-foreground">
                                <tr>
                                    <th className="px-4 py-3">Campaign</th>
                                    <th className="px-4 py-3">Organization</th>
                                    <th className="px-4 py-3">Agent</th>
                                    <th className="px-4 py-3 text-right">Contacts</th>
                                    <th className="px-4 py-3">Status</th>
                                    <th className="px-4 py-3">Created</th>
                                    <th className="px-4 py-3 text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y">
                                {campaigns.data.length === 0 ? (
                                    <tr>
                                        <td
                                            colSpan={7}
                                            className="px-4 py-12 text-center text-muted-foreground"
                                        >
                                            No campaigns found.
                                        </td>
                                    </tr>
                                ) : (
                                    campaigns.data.map((campaign) => (
                                        <tr key={campaign.id} className="hover:bg-muted/30">
                                            <td className="px-4 py-3">
                                                <Link
                                                    href={showCampaign(campaign.id).url}
                                                    className="font-medium hover:underline"
                                                >
                                                    {campaign.name}
                                                </Link>
                                                <div className="font-mono text-xs text-muted-foreground">
                                                    From {campaign.from_number}
                                                </div>
                                            </td>
                                            <td className="px-4 py-3">
                                                {campaign.organization_name ??
                                                    `#${campaign.organization_id}`}
                                            </td>
                                            <td className="px-4 py-3">
                                                {campaign.agent_name ?? `#${campaign.agent_id}`}
                                            </td>
                                            <td className="px-4 py-3 text-right font-mono">
                                                {campaign.total_contacts.toLocaleString()}
                                            </td>
                                            <td className="px-4 py-3">
                                                <Badge variant={statusVariant(campaign.status)}>
                                                    {campaign.status}
                                                </Badge>
                                            </td>
                                            <td className="px-4 py-3 text-xs text-muted-foreground">
                                                {campaign.created_at
                                                    ? new Date(
                                                          campaign.created_at,
                                                      ).toLocaleDateString()
                                                    : '—'}
                                            </td>
                                            <td className="px-4 py-3 text-right">
                                                <Button variant="ghost" size="icon" asChild>
                                                    <Link href={showCampaign(campaign.id).url}>
                                                        <Eye className="size-4" />
                                                    </Link>
                                                </Button>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>

                    <Pagination meta={campaigns.meta} links={campaigns.links} />
                </div>
            </div>

            {/* Create Campaign Drawer */}
            <Sheet open={createOpen} onOpenChange={setCreateOpen}>
                <SheetContent className="overflow-y-auto sm:max-w-md">
                    <SheetHeader>
                        <SheetTitle>New Outbound Campaign</SheetTitle>
                        <SheetDescription>
                            Upload a CSV or XLSX file with a `phone` (E.164) column, optional
                            `name` and `context`.
                        </SheetDescription>
                    </SheetHeader>

                    <form onSubmit={handleSubmit} className="mt-6 space-y-4 px-4">
                        <div className="space-y-1.5">
                            <Label>Organization</Label>
                            <OrganizationCombobox
                                organizations={organizations}
                                value={form.data.organization_id}
                                onChange={(value) => {
                                    form.setData((prev) => ({
                                        ...prev,
                                        organization_id: value,
                                        agent_id: '',
                                    }));
                                }}
                                placeholder="Select organization"
                            />
                            <InputError message={form.errors.organization_id} />
                        </div>

                        <div className="space-y-1.5">
                            <Label>Agent</Label>
                            <Select
                                value={form.data.agent_id}
                                onValueChange={(value) => {
                                    const selected = orgAgents.find(
                                        (a) => String(a.id) === value,
                                    );
                                    form.setData((prev) => ({
                                        ...prev,
                                        agent_id: value,
                                        from_number:
                                            prev.from_number || selected?.phone_number || '',
                                    }));
                                }}
                            >
                                <SelectTrigger className="w-full">
                                    <SelectValue
                                        placeholder={
                                            orgAgents.length === 0
                                                ? 'No agents for org'
                                                : 'Select agent'
                                        }
                                    />
                                </SelectTrigger>
                                <SelectContent>
                                    {orgAgents.map((agent) => (
                                        <SelectItem key={agent.id} value={String(agent.id)}>
                                            {agent.name} ({agent.phone_number})
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            <InputError message={form.errors.agent_id} />
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="camp-name">Campaign Name</Label>
                            <Input
                                id="camp-name"
                                value={form.data.name}
                                onChange={(e) => form.setData('name', e.target.value)}
                                required
                            />
                            <InputError message={form.errors.name} />
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="camp-from">From Number (E.164)</Label>
                            <Input
                                id="camp-from"
                                placeholder="+14155550100"
                                value={form.data.from_number}
                                onChange={(e) => form.setData('from_number', e.target.value)}
                            />
                            <InputError message={form.errors.from_number} />
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="camp-file">Contacts File (CSV / XLSX)</Label>
                            <label
                                htmlFor="camp-file"
                                className="flex cursor-pointer items-center gap-2 rounded-md border border-dashed px-3 py-3 text-sm text-muted-foreground hover:bg-muted/30"
                            >
                                <Upload className="size-4 shrink-0" />
                                <span className="truncate">
                                    {form.data.contacts_file
                                        ? form.data.contacts_file.name
                                        : 'Choose .csv or .xlsx file...'}
                                </span>
                            </label>
                            <input
                                id="camp-file"
                                type="file"
                                accept=".csv,.txt,.xlsx,.xls"
                                className="hidden"
                                onChange={(e) =>
                                    void handleFileChange(e.target.files?.[0] ?? null)
                                }
                            />
                            <InputError message={form.errors.contacts_file} />
                        </div>

                        {previewError && (
                            <p className="text-xs text-destructive">{previewError}</p>
                        )}

                        {preview && (
                            <div className="space-y-1.5 rounded-md border bg-muted/40 p-3 text-xs">
                                <div className="font-medium text-foreground">
                                    Validation Summary
                                </div>
                                <div className="grid grid-cols-2 gap-1">
                                    <span className="text-emerald-600 dark:text-emerald-400">
                                        Accepted: {preview.accepted_count}
                                    </span>
                                    <span className="text-amber-600 dark:text-amber-400">
                                        Duplicates: {preview.duplicates_count}
                                    </span>
                                    <span className="text-red-600 dark:text-red-400">
                                        Invalid: {preview.invalid.length}
                                    </span>
                                    <span className="text-red-600 dark:text-red-400">
                                        Blocked (active): {preview.blocked.length}
                                    </span>
                                </div>
                            </div>
                        )}

                        <label className="flex items-center gap-2 text-sm">
                            <Checkbox
                                checked={form.data.start_immediately}
                                onCheckedChange={(checked) =>
                                    form.setData('start_immediately', checked === true)
                                }
                            />
                            Start dialing immediately
                        </label>

                        <SheetFooter className="pt-4">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setCreateOpen(false)}
                            >
                                Cancel
                            </Button>
                            <Button type="submit" disabled={form.processing}>
                                Create Campaign
                            </Button>
                        </SheetFooter>
                    </form>
                </SheetContent>
            </Sheet>

            {/* Filter Drawer */}
            <Sheet open={filterDrawerOpen} onOpenChange={setFilterDrawerOpen}>
                <SheetContent className="overflow-y-auto sm:max-w-sm">
                    <SheetHeader>
                        <SheetTitle>Filter Campaigns</SheetTitle>
                        <SheetDescription>
                            Filter campaign history by organization, agent, status, and dates.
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
                                    <SelectItem value="draft">Draft</SelectItem>
                                    <SelectItem value="queued">Queued</SelectItem>
                                    <SelectItem value="running">Running</SelectItem>
                                    <SelectItem value="paused">Paused</SelectItem>
                                    <SelectItem value="stopped">Stopped</SelectItem>
                                    <SelectItem value="completed">Completed</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                            <div className="space-y-1.5">
                                <Label>From</Label>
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
                                <Label>To</Label>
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

CampaignsIndex.layout = {
    breadcrumbs,
};
