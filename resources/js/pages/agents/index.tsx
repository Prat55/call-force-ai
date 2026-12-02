import { Head, router, useForm } from '@inertiajs/react';
import { Pencil, Plus, Search, SlidersHorizontal, Trash2, X } from 'lucide-react';
import { useState } from 'react';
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
    destroy as destroyAgent,
    index as agentsIndex,
    store as storeAgent,
    update as updateAgent,
} from '@/routes/agents';
import type { BreadcrumbItem } from '@/types';
import type { Agent, OrganizationOption, PaginatedResponse } from '@/types/models';

type Filters = {
    search?: string;
    organization_id?: string;
    status?: string;
    direction?: string;
    call_type?: string;
    sort?: string;
    direction_order?: string;
};

type Props = {
    agents: PaginatedResponse<Agent>;
    organizations: OrganizationOption[];
    filters: Filters;
};

const breadcrumbs: BreadcrumbItem[] = [
    {
        title: 'Agents',
        href: agentsIndex().url,
    },
];

const AVAILABLE_LANGUAGES = ['en-US', 'en-GB', 'es-ES', 'fr-FR', 'de-DE'];
const AVAILABLE_VOICES = ['alloy', 'echo', 'nova', 'shimmer', 'onyx'];

export default function AgentsIndex({ agents, organizations, filters }: Props) {
    const { can } = usePermission();
    const canManage = can('agents.manage');

    const [drawerOpen, setDrawerOpen] = useState(false);
    const [filterDrawerOpen, setFilterDrawerOpen] = useState(false);
    const [editingAgent, setEditingAgent] = useState<Agent | null>(null);

    const [filterState, setFilterState] = useState<Filters>({
        search: filters.search ?? '',
        organization_id: filters.organization_id ?? '',
        status: filters.status ?? '',
        direction: filters.direction ?? '',
        call_type: filters.call_type ?? '',
        sort: filters.sort ?? 'created_at',
        direction_order: filters.direction_order ?? 'desc',
    });

    const form = useForm({
        organization_id: organizations[0]?.id ? String(organizations[0].id) : '',
        name: '',
        phone_number: '',
        voice: 'alloy',
        languages: ['en-US'] as string[],
        direction: 'outbound' as 'inbound' | 'outbound',
        call_type: 'sip' as 'sip' | 'web',
        status: 'active' as 'active' | 'inactive',
        transfer_enabled: false,
        transfer_number: '',
        transfer_conditions: '',
    });

    const applyFilters = (nextFilters: Filters) => {
        setFilterState(nextFilters);
        const query: Record<string, string> = {};
        Object.entries(nextFilters).forEach(([key, value]) => {
            if (value !== undefined && value !== '') {
                query[key] = value;
            }
        });
        router.get(agentsIndex().url, query, {
            preserveState: true,
            replace: true,
        });
    };

    const resetFilters = () => {
        applyFilters({
            search: '',
            organization_id: '',
            status: '',
            direction: '',
            call_type: '',
            sort: 'created_at',
            direction_order: 'desc',
        });
    };

    const openCreateDrawer = () => {
        setEditingAgent(null);
        form.reset();
        form.clearErrors();
        form.setData('organization_id', organizations[0]?.id ? String(organizations[0].id) : '');
        setDrawerOpen(true);
    };

    const openEditDrawer = (agent: Agent) => {
        setEditingAgent(agent);
        form.clearErrors();
        form.setData({
            organization_id: String(agent.organization_id),
            name: agent.name,
            phone_number: agent.phone_number,
            voice: agent.voice,
            languages: agent.languages.length > 0 ? agent.languages : ['en-US'],
            direction: agent.direction,
            call_type: agent.call_type,
            status: agent.status,
            transfer_enabled: agent.transfer_enabled,
            transfer_number: agent.transfer_number ?? '',
            transfer_conditions: agent.transfer_conditions ?? '',
        });
        setDrawerOpen(true);
    };

    const toggleLanguage = (lang: string, checked: boolean) => {
        const next = checked
            ? [...form.data.languages, lang]
            : form.data.languages.filter((item) => item !== lang);
        form.setData('languages', next);
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (editingAgent) {
            form.put(updateAgent(editingAgent.id).url, {
                onSuccess: () => setDrawerOpen(false),
            });
        } else {
            form.post(storeAgent().url, {
                onSuccess: () => {
                    setDrawerOpen(false);
                    form.reset();
                },
            });
        }
    };

    const activeFilterCount = [
        filterState.organization_id,
        filterState.status,
        filterState.direction,
        filterState.call_type,
    ].filter((v) => v !== undefined && v !== '').length;

    return (
        <>
            <Head title="Agents" />

            <div className="flex flex-1 flex-col gap-4 p-4 md:p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <h1 className="text-2xl font-semibold tracking-tight">Agents</h1>
                        <p className="text-sm text-muted-foreground">
                            Manage AI voice agents, phone numbers, voices, and transfer rules.
                        </p>
                    </div>

                    {canManage && (
                        <Button onClick={openCreateDrawer}>
                            <Plus className="mr-2 size-4" />
                            New Agent
                        </Button>
                    )}
                </div>

                {/* Search & Filter Trigger Bar */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="relative w-full max-w-sm">
                        <Search className="absolute top-2.5 left-2.5 size-4 text-muted-foreground" />
                        <Input
                            placeholder="Search name, phone, or voice..."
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
                                    <th className="px-4 py-3">Agent</th>
                                    <th className="px-4 py-3">Organization</th>
                                    <th className="px-4 py-3">Direction / Type</th>
                                    <th className="px-4 py-3">Voice & Languages</th>
                                    <th className="px-4 py-3">Status</th>
                                    <th className="px-4 py-3">Transfer</th>
                                    {canManage && <th className="px-4 py-3 text-right">Actions</th>}
                                </tr>
                            </thead>
                            <tbody className="divide-y">
                                {agents.data.length === 0 ? (
                                    <tr>
                                        <td
                                            colSpan={canManage ? 7 : 6}
                                            className="px-4 py-12 text-center text-muted-foreground"
                                        >
                                            No agents match your current filters.
                                        </td>
                                    </tr>
                                ) : (
                                    agents.data.map((agent) => (
                                        <tr key={agent.id} className="hover:bg-muted/30">
                                            <td className="px-4 py-3">
                                                <div className="font-medium text-foreground">
                                                    {agent.name}
                                                </div>
                                                <div className="font-mono text-xs text-muted-foreground">
                                                    {agent.phone_number}
                                                </div>
                                            </td>
                                            <td className="px-4 py-3">
                                                {agent.organization_name ?? `#${agent.organization_id}`}
                                            </td>
                                            <td className="px-4 py-3">
                                                <div className="flex items-center gap-1.5">
                                                    <Badge variant="outline" className="capitalize">
                                                        {agent.direction}
                                                    </Badge>
                                                    <Badge variant="outline" className="uppercase">
                                                        {agent.call_type}
                                                    </Badge>
                                                </div>
                                            </td>
                                            <td className="px-4 py-3">
                                                <div className="capitalize">{agent.voice}</div>
                                                <div className="text-xs text-muted-foreground">
                                                    {agent.languages.join(', ')}
                                                </div>
                                            </td>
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
                                            <td className="px-4 py-3 text-xs text-muted-foreground">
                                                {agent.transfer_enabled
                                                    ? agent.transfer_number
                                                    : 'Disabled'}
                                            </td>
                                            {canManage && (
                                                <td className="px-4 py-3 text-right">
                                                    <div className="flex items-center justify-end gap-1">
                                                        <Button
                                                            variant="ghost"
                                                            size="icon"
                                                            onClick={() => openEditDrawer(agent)}
                                                            title="Edit agent"
                                                        >
                                                            <Pencil className="size-4" />
                                                        </Button>
                                                        <Button
                                                            variant="ghost"
                                                            size="icon"
                                                            title="Delete agent"
                                                            onClick={() =>
                                                                router.delete(
                                                                    destroyAgent(agent.id).url,
                                                                    { preserveScroll: true },
                                                                )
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

                    <Pagination meta={agents.meta} links={agents.links} />
                </div>
            </div>

            {/* Create / Edit Agent Drawer */}
            <Sheet open={drawerOpen} onOpenChange={setDrawerOpen}>
                <SheetContent className="overflow-y-auto sm:max-w-md">
                    <SheetHeader>
                        <SheetTitle>{editingAgent ? 'Edit Agent' : 'New Agent'}</SheetTitle>
                        <SheetDescription>
                            Configure voice agent identity, routing, and transfer settings.
                        </SheetDescription>
                    </SheetHeader>

                    <form onSubmit={handleSubmit} className="mt-6 space-y-4 px-4">
                        <div className="space-y-1.5">
                            <Label>Organization</Label>
                            <Select
                                value={form.data.organization_id}
                                onValueChange={(value) => form.setData('organization_id', value)}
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
                            <InputError message={form.errors.organization_id} />
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="agent-name">Agent Name</Label>
                            <Input
                                id="agent-name"
                                value={form.data.name}
                                onChange={(e) => form.setData('name', e.target.value)}
                                required
                            />
                            <InputError message={form.errors.name} />
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="agent-phone">Phone Number (E.164)</Label>
                            <Input
                                id="agent-phone"
                                placeholder="+14155550100"
                                value={form.data.phone_number}
                                onChange={(e) => form.setData('phone_number', e.target.value)}
                                required
                            />
                            <InputError message={form.errors.phone_number} />
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                            <div className="space-y-1.5">
                                <Label>Direction</Label>
                                <Select
                                    value={form.data.direction}
                                    onValueChange={(value) =>
                                        form.setData('direction', value as 'inbound' | 'outbound')
                                    }
                                >
                                    <SelectTrigger className="w-full">
                                        <SelectValue placeholder="Created At" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="inbound">Inbound</SelectItem>
                                        <SelectItem value="outbound">Outbound</SelectItem>
                                    </SelectContent>
                                </Select>
                                <InputError message={form.errors.direction} />
                            </div>

                            <div className="space-y-1.5">
                                <Label>Call Type</Label>
                                <Select
                                    value={form.data.call_type}
                                    onValueChange={(value) =>
                                        form.setData('call_type', value as 'sip' | 'web')
                                    }
                                >
                                    <SelectTrigger className="w-full">
                                        <SelectValue placeholder="Created At" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="sip">SIP</SelectItem>
                                        <SelectItem value="web">Web</SelectItem>
                                    </SelectContent>
                                </Select>
                                <InputError message={form.errors.call_type} />
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                            <div className="space-y-1.5">
                                <Label>Voice</Label>
                                <Select
                                    value={form.data.voice}
                                    onValueChange={(value) => form.setData('voice', value)}
                                >
                                    <SelectTrigger className="w-full">
                                        <SelectValue placeholder="Created At" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {AVAILABLE_VOICES.map((voice) => (
                                            <SelectItem
                                                key={voice}
                                                value={voice}
                                                className="capitalize"
                                            >
                                                {voice}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                                <InputError message={form.errors.voice} />
                            </div>

                            <div className="space-y-1.5">
                                <Label>Status</Label>
                                <Select
                                    value={form.data.status}
                                    onValueChange={(value) =>
                                        form.setData('status', value as 'active' | 'inactive')
                                    }
                                >
                                    <SelectTrigger className="w-full">
                                        <SelectValue placeholder="Created At" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="active">Active</SelectItem>
                                        <SelectItem value="inactive">Inactive</SelectItem>
                                    </SelectContent>
                                </Select>
                                <InputError message={form.errors.status} />
                            </div>
                        </div>

                        <div className="space-y-2">
                            <Label>Languages</Label>
                            <div className="flex flex-wrap gap-3">
                                {AVAILABLE_LANGUAGES.map((lang) => (
                                    <label key={lang} className="flex items-center gap-1.5 text-sm">
                                        <Checkbox
                                            checked={form.data.languages.includes(lang)}
                                            onCheckedChange={(checked) =>
                                                toggleLanguage(lang, checked === true)
                                            }
                                        />
                                        {lang}
                                    </label>
                                ))}
                            </div>
                            <InputError message={form.errors.languages} />
                        </div>

                        <div className="space-y-3 border-t pt-3">
                            <label className="flex items-center gap-2 text-sm font-medium">
                                <Checkbox
                                    checked={form.data.transfer_enabled}
                                    onCheckedChange={(checked) =>
                                        form.setData('transfer_enabled', checked === true)
                                    }
                                />
                                Enable Call Transfer
                            </label>

                            {form.data.transfer_enabled && (
                                <>
                                    <div className="space-y-1.5">
                                        <Label htmlFor="transfer-number">
                                            Transfer Number (E.164)
                                        </Label>
                                        <Input
                                            id="transfer-number"
                                            placeholder="+14155550199"
                                            value={form.data.transfer_number}
                                            onChange={(e) =>
                                                form.setData('transfer_number', e.target.value)
                                            }
                                            required
                                        />
                                        <InputError message={form.errors.transfer_number} />
                                    </div>

                                    <div className="space-y-1.5">
                                        <Label htmlFor="transfer-conditions">
                                            Transfer Conditions
                                        </Label>
                                        <textarea
                                            id="transfer-conditions"
                                            rows={3}
                                            className="w-full rounded-md border bg-background px-3 py-2 text-sm"
                                            value={form.data.transfer_conditions}
                                            onChange={(e) =>
                                                form.setData('transfer_conditions', e.target.value)
                                            }
                                        />
                                        <InputError message={form.errors.transfer_conditions} />
                                    </div>
                                </>
                            )}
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
                                {editingAgent ? 'Save Changes' : 'Create Agent'}
                            </Button>
                        </SheetFooter>
                    </form>
                </SheetContent>
            </Sheet>

            {/* Filter Drawer */}
            <Sheet open={filterDrawerOpen} onOpenChange={setFilterDrawerOpen}>
                <SheetContent className="overflow-y-auto sm:max-w-sm">
                    <SheetHeader>
                        <SheetTitle>Filter Agents</SheetTitle>
                        <SheetDescription>
                            Narrow down agents by organization, status, direction, and call type.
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
                                <SelectTrigger>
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
                                <SelectTrigger>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">All statuses</SelectItem>
                                    <SelectItem value="active">Active</SelectItem>
                                    <SelectItem value="inactive">Inactive</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="space-y-1.5">
                            <Label>Direction</Label>
                            <Select
                                value={filterState.direction || 'all'}
                                onValueChange={(value) =>
                                    setFilterState({
                                        ...filterState,
                                        direction: value === 'all' ? '' : value,
                                    })
                                }
                            >
                                <SelectTrigger>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">Any direction</SelectItem>
                                    <SelectItem value="inbound">Inbound</SelectItem>
                                    <SelectItem value="outbound">Outbound</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="space-y-1.5">
                            <Label>Call Type</Label>
                            <Select
                                value={filterState.call_type || 'all'}
                                onValueChange={(value) =>
                                    setFilterState({
                                        ...filterState,
                                        call_type: value === 'all' ? '' : value,
                                    })
                                }
                            >
                                <SelectTrigger>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">Any call type</SelectItem>
                                    <SelectItem value="sip">SIP</SelectItem>
                                    <SelectItem value="web">Web</SelectItem>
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
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-1.5">
                                <Label>Direction</Label>
                                <Select
                                    value={filterState.direction_order || 'desc'}
                                    onValueChange={(value) =>
                                        setFilterState({ ...filterState, direction_order: value })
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
        </>
    );
}

AgentsIndex.layout = {
    breadcrumbs,
};
