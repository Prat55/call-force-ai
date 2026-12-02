<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Http\Requests\Campaign\StoreCampaignRequest;
use App\Http\Resources\CampaignContactResource;
use App\Http\Resources\CampaignResource;
use App\Models\Agent;
use App\Models\Campaign;
use App\Models\Organization;
use App\Services\CampaignImportService;
use App\Services\CampaignService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class CampaignController extends Controller
{
    public function __construct(
        protected CampaignService $campaignService,
        protected CampaignImportService $importService,
    ) {}

    public function index(Request $request): Response
    {
        $filters = $request->only([
            'search',
            'organization_id',
            'agent_id',
            'status',
            'date_from',
            'date_to',
        ]);

        $campaigns = $this->campaignService->list($filters);

        return Inertia::render('campaigns/index', [
            'campaigns' => CampaignResource::collection($campaigns),
            'filters' => $filters,
            'organizations' => Organization::query()->orderBy('name')->limit(200)->get(['id', 'name']),
            'agents' => Agent::query()->orderBy('name')->limit(200)->get(['id', 'organization_id', 'name', 'phone_number']),
        ]);
    }

    public function store(StoreCampaignRequest $request): RedirectResponse
    {
        /** @var UploadedFile $file */
        $file = $request->file('contacts_file');

        /** @var array{organization_id: int, agent_id: int, from_number?: string|null, name: string, start_immediately?: bool} $validated */
        $validated = $request->validated();

        $result = $this->campaignService->createAndImport($validated, $file);

        return redirect()
            ->route('campaigns.show', $result['campaign'])
            ->with('success', 'Campaign created.')
            ->with('import_summary', $result['summary']);
    }

    public function preview(Request $request): JsonResponse
    {
        $request->validate([
            'organization_id' => ['required', 'integer', 'exists:organizations,id'],
            'contacts_file' => ['required', 'file', 'mimes:csv,txt,xlsx,xls', 'max:10240'],
        ]);

        /** @var UploadedFile $file */
        $file = $request->file('contacts_file');
        $parsed = $this->importService->parseAndValidate($file, (int) $request->input('organization_id'));

        return response()->json([
            'accepted_count' => $parsed['accepted_count'],
            'invalid' => $parsed['invalid'],
            'duplicates_count' => $parsed['duplicates_count'],
            'blocked' => $parsed['blocked'],
        ]);
    }

    public function show(Request $request, Campaign $campaign): Response
    {
        $campaign->load(['organization:id,name', 'agent:id,name,phone_number']);

        $contactStatus = $request->query('contact_status');
        $contacts = $campaign->contacts()
            ->when(is_string($contactStatus) && $contactStatus !== '', fn ($q) => $q->where('status', $contactStatus))
            ->orderBy('id')
            ->paginate(25)
            ->withQueryString();

        return Inertia::render('campaigns/show', [
            'campaign' => (new CampaignResource($campaign))->resolve(),
            'counts' => $this->campaignService->statusCounts($campaign),
            'contacts' => CampaignContactResource::collection($contacts),
            'contactStatusFilter' => is_string($contactStatus) ? $contactStatus : '',
            'importSummary' => $request->session()->get('import_summary'),
        ]);
    }

    public function start(Campaign $campaign): RedirectResponse
    {
        $this->campaignService->start($campaign);

        return back()->with('success', 'Campaign started.');
    }

    public function pause(Campaign $campaign): RedirectResponse
    {
        $this->campaignService->pause($campaign);

        return back()->with('success', 'Campaign paused.');
    }

    public function resume(Campaign $campaign): RedirectResponse
    {
        $this->campaignService->resume($campaign);

        return back()->with('success', 'Campaign resumed.');
    }

    public function stop(Campaign $campaign): RedirectResponse
    {
        $this->campaignService->stop($campaign);

        return back()->with('success', 'Campaign stopped.');
    }

    public function status(Campaign $campaign): JsonResponse
    {
        return response()->json([
            'status' => $campaign->status->value,
            'total_contacts' => $campaign->total_contacts,
            'counts' => $this->campaignService->statusCounts($campaign),
            'started_at' => $campaign->started_at?->toIso8601String(),
            'finished_at' => $campaign->finished_at?->toIso8601String(),
        ]);
    }

    public function export(Campaign $campaign): StreamedResponse
    {
        $filename = "campaign-{$campaign->id}-contacts.csv";

        return response()->streamDownload(function () use ($campaign): void {
            $handle = fopen('php://output', 'w');
            if ($handle === false) {
                return;
            }

            fputcsv($handle, [
                'Phone (E.164)',
                'Name',
                'Context',
                'Status',
                'Attempts',
                'Duration (s)',
                'Last Attempt At',
            ]);

            $campaign->contacts()->orderBy('id')->chunkById(500, function ($contacts) use ($handle): void {
                foreach ($contacts as $contact) {
                    fputcsv($handle, [
                        $contact->phone_e164,
                        $contact->name ?? '',
                        $contact->context ?? '',
                        $contact->status->value,
                        $contact->attempts,
                        $contact->duration_seconds,
                        $contact->last_attempt_at?->toIso8601String() ?? '',
                    ]);
                }
            });

            fclose($handle);
        }, $filename, [
            'Content-Type' => 'text/csv; charset=UTF-8',
        ]);
    }
}
