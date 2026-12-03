import { Head, Link, router, setLayoutProps, usePage } from '@inertiajs/react';
import { AlertCircle, ArrowLeft, Download, Pause, Play, Square } from 'lucide-react';
import { useEffect, useState } from 'react';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { Pagination } from '@/components/pagination';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { usePermission } from '@/hooks/use-permission';
import {
    exportMethod as exportCampaign,
    index as campaignsIndex,
    pause as pauseCampaign,
    resume as resumeCampaign,
    show as showCampaign,
    start as startCampaign,
    status as campaignStatusUrl,
    stop as stopCampaign,
} from '@/routes/campaigns';
import type {
    Campaign,
    CampaignContact,
    CampaignStatus,
    PaginatedResponse,
} from '@/types/models';

type ImportSummary = {
    accepted_count: number;
    invalid: Array<{ row: number; phone: string; reason: string }>;
    duplicates_count: number;
    blocked: Array<{ row: number; phone: string }>;
};

type Props = {
    campaign: Campaign;
    counts: Record<string, number>;
    contacts: PaginatedResponse<CampaignContact>;
    contactStatusFilter: string;
    importSummary?: ImportSummary | null;
};

export default function CampaignShow({
    campaign,
    counts: initialCounts,
    contacts,
    contactStatusFilter,
    importSummary,
}: Props) {
    const { can } = usePermission();
    const canManage = can('campaigns.manage');
    const { errors } = usePage<{ errors: Record<string, string> }>().props;

    const [liveStatus, setLiveStatus] = useState<CampaignStatus>(campaign.status);
    const [counts, setCounts] = useState<Record<string, number>>(initialCounts);
    const [confirmStop, setConfirmStop] = useState(false);

    setLayoutProps({
        breadcrumbs: [
            { title: 'Campaigns', href: campaignsIndex().url },
            { title: campaign.name, href: showCampaign(campaign.id).url },
        ],
    });

    useEffect(() => {
        setLiveStatus(campaign.status);
        setCounts(initialCounts);
    }, [campaign.status, initialCounts]);

    // Poll every 2.5s while campaign is queued or running.
    useEffect(() => {
        if (liveStatus !== 'running' && liveStatus !== 'queued') {
            return;
        }

        const interval = setInterval(async () => {
            try {
                const res = await fetch(campaignStatusUrl(campaign.id).url, {
                    headers: { Accept: 'application/json' },
                });
                if (!res.ok) {
                    return;
                }
                const data = (await res.json()) as {
                    status: CampaignStatus;
                    counts: Record<string, number>;
                };
                setLiveStatus(data.status);
                setCounts(data.counts);
                if (data.status === 'completed' || data.status === 'stopped') {
                    router.reload({ only: ['campaign', 'contacts', 'counts'] });
                }
            } catch {
                // Ignore transient polling errors
            }
        }, 2500);

        return () => clearInterval(interval);
    }, [campaign.id, liveStatus]);

    const processedCount =
        (counts.ended ?? 0) +
        (counts.declined ?? 0) +
        (counts.unanswered ?? 0) +
        (counts.failed ?? 0) +
        (counts.cancelled ?? 0);

    const progressPercent =
        campaign.total_contacts > 0
            ? Math.min(100, Math.round((processedCount / campaign.total_contacts) * 100))
            : 0;

    return (
        <>
            <Head title={campaign.name} />

            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                        <Button variant="outline" size="icon" asChild>
                            <Link href={campaignsIndex().url}>
                                <ArrowLeft className="size-4" />
                            </Link>
                        </Button>
                        <div>
                            <div className="flex items-center gap-2">
                                <h1 className="text-2xl font-semibold tracking-tight">
                                    {campaign.name}
                                </h1>
                                <Badge>{liveStatus}</Badge>
                            </div>
                            <p className="text-sm text-muted-foreground">
                                {campaign.organization_name} · Agent {campaign.agent_name} · From{' '}
                                {campaign.from_number}
                            </p>
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        {canManage && liveStatus === 'draft' && (
                            <Button
                                onClick={() =>
                                    router.post(startCampaign(campaign.id).url, {}, { preserveScroll: true })
                                }
                            >
                                <Play className="mr-2 size-4" />
                                Start
                            </Button>
                        )}
                        {canManage && liveStatus === 'running' && (
                            <Button
                                variant="outline"
                                onClick={() =>
                                    router.post(pauseCampaign(campaign.id).url, {}, { preserveScroll: true })
                                }
                            >
                                <Pause className="mr-2 size-4" />
                                Pause
                            </Button>
                        )}
                        {canManage && liveStatus === 'paused' && (
                            <Button
                                onClick={() =>
                                    router.post(resumeCampaign(campaign.id).url, {}, { preserveScroll: true })
                                }
                            >
                                <Play className="mr-2 size-4" />
                                Resume
                            </Button>
                        )}
                        {canManage &&
                            (liveStatus === 'running' ||
                                liveStatus === 'paused' ||
                                liveStatus === 'queued') && (
                                <Button
                                    variant="destructive"
                                    onClick={() => setConfirmStop(true)}
                                >
                                    <Square className="mr-2 size-4" />
                                    Stop
                                </Button>
                            )}

                        <Button variant="outline" asChild>
                            <a href={exportCampaign(campaign.id).url}>
                                <Download className="mr-2 size-4" />
                                Download Report
                            </a>
                        </Button>
                    </div>
                </div>

                {errors.campaign && (
                    <Alert variant="destructive" className="border-destructive/50 bg-destructive/10 text-destructive">
                        <AlertCircle className="size-4" />
                        <AlertTitle>Cannot update campaign</AlertTitle>
                        <AlertDescription className="text-destructive/90">
                            {errors.campaign}
                        </AlertDescription>
                    </Alert>
                )}

                {importSummary && (
                    <Card>
                        <CardHeader className="pb-2">
                            <CardTitle className="text-sm">Import Summary</CardTitle>
                        </CardHeader>
                        <CardContent className="flex flex-wrap gap-4 text-sm">
                            <span className="text-emerald-600 dark:text-emerald-400">
                                Accepted: {importSummary.accepted_count}
                            </span>
                            <span className="text-amber-600 dark:text-amber-400">
                                Duplicates skipped: {importSummary.duplicates_count}
                            </span>
                            <span className="text-red-600 dark:text-red-400">
                                Invalid rows: {importSummary.invalid.length}
                            </span>
                            <span className="text-red-600 dark:text-red-400">
                                Blocked (active elsewhere): {importSummary.blocked.length}
                            </span>
                        </CardContent>
                    </Card>
                )}

                {/* Progress & Live Counts */}
                <Card>
                    <CardHeader className="pb-2">
                        <div className="flex items-center justify-between">
                            <CardTitle className="text-base">Dialing Progress</CardTitle>
                            <span className="font-mono text-sm">
                                {processedCount} / {campaign.total_contacts} ({progressPercent}%)
                            </span>
                        </div>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="h-2.5 w-full overflow-hidden rounded-full bg-muted">
                            <div
                                className="h-full bg-primary transition-all duration-300"
                                style={{ width: `${progressPercent}%` }}
                            />
                        </div>

                        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
                            {Object.entries(counts).map(([key, value]) => (
                                <div key={key} className="rounded-md border p-2.5 text-center">
                                    <div className="text-xs uppercase text-muted-foreground">
                                        {key}
                                    </div>
                                    <div className="mt-1 font-mono text-lg font-semibold">
                                        {value}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </CardContent>
                </Card>

                {/* Contacts Table */}
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between">
                        <CardTitle>Contacts</CardTitle>
                        <Select
                            value={contactStatusFilter || 'all'}
                            onValueChange={(value) =>
                                router.get(
                                    showCampaign(campaign.id).url,
                                    value === 'all' ? {} : { contact_status: value },
                                    { preserveState: true, replace: true },
                                )
                            }
                        >
                            <SelectTrigger className="w-[160px]">
                                <SelectValue placeholder="All statuses" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">All statuses</SelectItem>
                                <SelectItem value="pending">Pending</SelectItem>
                                <SelectItem value="dialing">Dialing</SelectItem>
                                <SelectItem value="in_progress">In Progress</SelectItem>
                                <SelectItem value="ended">Ended</SelectItem>
                                <SelectItem value="declined">Declined</SelectItem>
                                <SelectItem value="unanswered">Unanswered</SelectItem>
                                <SelectItem value="failed">Failed</SelectItem>
                                <SelectItem value="cancelled">Cancelled</SelectItem>
                            </SelectContent>
                        </Select>
                    </CardHeader>
                    <CardContent className="p-0">
                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-sm">
                                <thead className="border-y bg-muted/40 text-xs uppercase text-muted-foreground">
                                    <tr>
                                        <th className="px-4 py-3">Phone (E.164)</th>
                                        <th className="px-4 py-3">Name</th>
                                        <th className="px-4 py-3">Status</th>
                                        <th className="px-4 py-3 text-right">Attempts</th>
                                        <th className="px-4 py-3 text-right">Duration</th>
                                        <th className="px-4 py-3">Last Attempt</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y">
                                    {contacts.data.length === 0 ? (
                                        <tr>
                                            <td
                                                colSpan={6}
                                                className="px-4 py-8 text-center text-muted-foreground"
                                            >
                                                No contacts match this filter.
                                            </td>
                                        </tr>
                                    ) : (
                                        contacts.data.map((contact) => (
                                            <tr key={contact.id}>
                                                <td className="px-4 py-3 font-mono text-xs">
                                                    {contact.phone_e164}
                                                </td>
                                                <td className="px-4 py-3">
                                                    {contact.name ?? '—'}
                                                </td>
                                                <td className="px-4 py-3">
                                                    <Badge variant="outline">
                                                        {contact.status}
                                                    </Badge>
                                                </td>
                                                <td className="px-4 py-3 text-right font-mono">
                                                    {contact.attempts}
                                                </td>
                                                <td className="px-4 py-3 text-right font-mono">
                                                    {contact.duration_seconds}s
                                                </td>
                                                <td className="px-4 py-3 text-xs text-muted-foreground">
                                                    {contact.last_attempt_at
                                                        ? new Date(
                                                              contact.last_attempt_at,
                                                          ).toLocaleString()
                                                        : '—'}
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>
                        <Pagination meta={contacts.meta} links={contacts.links} />
                    </CardContent>
                </Card>
            </div>

            <ConfirmDialog
                open={confirmStop}
                onOpenChange={setConfirmStop}
                title="Stop campaign?"
                description="Stopping this campaign will permanently cancel all remaining pending contacts. This cannot be undone."
                confirmLabel="Stop Campaign"
                onConfirm={() =>
                    router.post(stopCampaign(campaign.id).url, {}, { preserveScroll: true })
                }
            />
        </>
    );
}
