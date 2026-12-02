<?php

declare(strict_types=1);

namespace App\Services;

use App\Enums\CampaignStatus;
use App\Enums\ContactStatus;
use App\Jobs\DialCampaignJob;
use App\Models\Agent;
use App\Models\Campaign;
use App\Models\CampaignContact;
use App\Models\Organization;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class CampaignService
{
    public function __construct(
        protected CampaignImportService $importService,
    ) {}

    /**
     * @param  array<string, mixed>  $filters
     * @return LengthAwarePaginator<int, Campaign>
     */
    public function list(array $filters, int $perPage = 25): LengthAwarePaginator
    {
        $query = Campaign::query()
            ->with(['organization:id,name', 'agent:id,name,phone_number'])
            ->latest('id');

        if (! empty($filters['search']) && is_string($filters['search'])) {
            $search = trim($filters['search']);
            $query->where('name', 'like', "%{$search}%");
        }

        if (! empty($filters['organization_id'])) {
            $query->where('organization_id', (int) $filters['organization_id']);
        }

        if (! empty($filters['agent_id'])) {
            $query->where('agent_id', (int) $filters['agent_id']);
        }

        if (! empty($filters['status']) && is_string($filters['status'])) {
            $query->where('status', $filters['status']);
        }

        if (! empty($filters['date_from']) && is_string($filters['date_from'])) {
            $query->whereDate('created_at', '>=', $filters['date_from']);
        }

        if (! empty($filters['date_to']) && is_string($filters['date_to'])) {
            $query->whereDate('created_at', '<=', $filters['date_to']);
        }

        return $query->paginate($perPage)->withQueryString();
    }

    /**
     * @param  array{organization_id: int, agent_id: int, from_number?: string|null, name: string, start_immediately?: bool}  $data
     * @return array{campaign: Campaign, summary: array<string, mixed>}
     */
    public function createAndImport(array $data, UploadedFile $file): array
    {
        $agent = Agent::query()->findOrFail($data['agent_id']);

        if ($agent->organization_id !== (int) $data['organization_id']) {
            throw ValidationException::withMessages([
                'agent_id' => 'Selected agent does not belong to the selected organization.',
            ]);
        }

        $parsed = $this->importService->parseAndValidate($file, (int) $data['organization_id']);

        if ($parsed['accepted_count'] === 0) {
            throw ValidationException::withMessages([
                'contacts_file' => 'No valid, unblocked contacts were found in the uploaded file.',
            ]);
        }

        $campaign = DB::transaction(function () use ($data, $agent, $parsed): Campaign {
            $campaign = Campaign::query()->create([
                'organization_id' => (int) $data['organization_id'],
                'agent_id' => $agent->id,
                'from_number' => ! empty($data['from_number']) ? $data['from_number'] : $agent->phone_number,
                'name' => $data['name'],
                'status' => CampaignStatus::Draft,
                'total_contacts' => $parsed['accepted_count'],
            ]);

            $now = now();
            $rows = [];
            foreach ($parsed['accepted'] as $contact) {
                $rows[] = [
                    'campaign_id' => $campaign->id,
                    'phone_e164' => $contact['phone_e164'],
                    'name' => $contact['name'],
                    'context' => $contact['context'],
                    'custom_fields' => $contact['custom_fields'] !== null
                        ? json_encode($contact['custom_fields'], JSON_THROW_ON_ERROR)
                        : null,
                    'status' => ContactStatus::Pending->value,
                    'attempts' => 0,
                    'duration_seconds' => 0,
                    'created_at' => $now,
                    'updated_at' => $now,
                ];
            }

            foreach (array_chunk($rows, 500) as $chunk) {
                CampaignContact::query()->insert($chunk);
            }

            return $campaign;
        });

        if (! empty($data['start_immediately'])) {
            $campaign = $this->start($campaign);
        }

        return [
            'campaign' => $campaign,
            'summary' => [
                'accepted_count' => $parsed['accepted_count'],
                'invalid' => $parsed['invalid'],
                'duplicates_count' => $parsed['duplicates_count'],
                'blocked' => $parsed['blocked'],
            ],
        ];
    }

    public function start(Campaign $campaign): Campaign
    {
        return DB::transaction(function () use ($campaign): Campaign {
            Organization::query()
                ->whereKey($campaign->organization_id)
                ->lockForUpdate()
                ->firstOrFail();

            $campaign->refresh();

            $agentHasActive = Campaign::query()
                ->where('agent_id', $campaign->agent_id)
                ->where('id', '!=', $campaign->id)
                ->whereIn('status', [
                    CampaignStatus::Queued->value,
                    CampaignStatus::Running->value,
                    CampaignStatus::Paused->value,
                ])
                ->exists();

            if ($agentHasActive) {
                throw ValidationException::withMessages([
                    'campaign' => 'This agent already has an active campaign.',
                ]);
            }

            $clashExists = CampaignContact::query()
                ->where('campaign_id', $campaign->id)
                ->whereIn('phone_e164', function ($sub) use ($campaign): void {
                    $sub->select('cc.phone_e164')
                        ->from('campaign_contacts as cc')
                        ->join('campaigns as c', 'c.id', '=', 'cc.campaign_id')
                        ->where('c.organization_id', $campaign->organization_id)
                        ->where('c.id', '!=', $campaign->id)
                        ->whereIn('c.status', [
                            CampaignStatus::Queued->value,
                            CampaignStatus::Running->value,
                            CampaignStatus::Paused->value,
                        ])
                        ->where('cc.status', '!=', ContactStatus::Cancelled->value);
                })
                ->exists();

            if ($clashExists) {
                throw ValidationException::withMessages([
                    'campaign' => 'One or more phone numbers are already in another active campaign for this organization.',
                ]);
            }

            $campaign->update([
                'status' => CampaignStatus::Running,
                'started_at' => $campaign->started_at ?? now(),
            ]);

            DialCampaignJob::dispatch($campaign->id);

            return $campaign;
        });
    }

    public function pause(Campaign $campaign): Campaign
    {
        if ($campaign->status === CampaignStatus::Running || $campaign->status === CampaignStatus::Queued) {
            $campaign->update(['status' => CampaignStatus::Paused]);
        }

        return $campaign;
    }

    public function resume(Campaign $campaign): Campaign
    {
        if ($campaign->status === CampaignStatus::Paused) {
            $campaign->update(['status' => CampaignStatus::Running]);
            DialCampaignJob::dispatch($campaign->id);
        }

        return $campaign;
    }

    public function stop(Campaign $campaign): Campaign
    {
        return DB::transaction(function () use ($campaign): Campaign {
            $campaign->update([
                'status' => CampaignStatus::Stopped,
                'finished_at' => now(),
            ]);

            CampaignContact::query()
                ->where('campaign_id', $campaign->id)
                ->where('status', ContactStatus::Pending->value)
                ->update([
                    'status' => ContactStatus::Cancelled->value,
                    'updated_at' => now(),
                ]);

            return $campaign;
        });
    }

    /**
     * @return array<string, int>
     */
    public function statusCounts(Campaign $campaign): array
    {
        $raw = CampaignContact::query()
            ->where('campaign_id', $campaign->id)
            ->selectRaw('status, COUNT(*) as aggregate')
            ->groupBy('status')
            ->pluck('aggregate', 'status');

        $counts = [];
        foreach (ContactStatus::cases() as $status) {
            $counts[$status->value] = (int) ($raw[$status->value] ?? 0);
        }

        return $counts;
    }
}
