<?php

declare(strict_types=1);

namespace App\Jobs;

use App\Enums\CampaignStatus;
use App\Enums\ContactStatus;
use App\Models\CallTransaction;
use App\Models\Campaign;
use App\Models\CampaignContact;
use App\Models\Organization;
use App\Services\FakeDialer;
use App\Services\WalletService;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Support\Facades\DB;

class DialCampaignJob implements ShouldQueue
{
    use Queueable;

    public function __construct(
        public int $campaignId,
    ) {}

    public function handle(FakeDialer $dialer, WalletService $walletService): void
    {
        $campaign = Campaign::query()->with('organization')->find($this->campaignId);

        if ($campaign === null || $campaign->status !== CampaignStatus::Running) {
            return;
        }

        /** @var list<int> $claimedIds */
        $claimedIds = DB::transaction(function () use ($campaign): array {
            $organization = Organization::query()
                ->whereKey($campaign->organization_id)
                ->lockForUpdate()
                ->first();

            if ($organization === null) {
                return [];
            }

            $inFlight = CampaignContact::query()
                ->join('campaigns', 'campaigns.id', '=', 'campaign_contacts.campaign_id')
                ->where('campaigns.organization_id', $organization->id)
                ->whereIn('campaign_contacts.status', [
                    ContactStatus::Dialing->value,
                    ContactStatus::InProgress->value,
                ])
                ->count();

            $freeSlots = max(0, $organization->concurrency_limit - $inFlight);
            if ($freeSlots === 0) {
                return [];
            }

            $ids = CampaignContact::query()
                ->where('campaign_id', $campaign->id)
                ->where('status', ContactStatus::Pending->value)
                ->orderBy('id')
                ->limit($freeSlots)
                ->lockForUpdate()
                ->pluck('id')
                ->all();

            if ($ids === []) {
                return [];
            }

            CampaignContact::query()
                ->whereIn('id', $ids)
                ->where('status', ContactStatus::Pending->value)
                ->update([
                    'status' => ContactStatus::Dialing->value,
                    'attempts' => DB::raw('attempts + 1'),
                    'last_attempt_at' => now(),
                    'updated_at' => now(),
                ]);

            return $ids;
        });

        if ($claimedIds !== []) {
            $contacts = CampaignContact::query()->whereIn('id', $claimedIds)->get();

            foreach ($contacts as $contact) {
                $result = $dialer->dial($contact);

                if ($result['outcome'] === 'answered') {
                    $contact->update([
                        'status' => ContactStatus::Ended,
                        'duration_seconds' => $result['duration_seconds'],
                    ]);

                    $callTx = CallTransaction::query()->create([
                        'organization_id' => $campaign->organization_id,
                        'agent_id' => $campaign->agent_id,
                        'campaign_id' => $campaign->id,
                        'duration_seconds' => $result['duration_seconds'],
                        'cost_cents' => $result['cost_cents'],
                        'revenue_cents' => $result['revenue_cents'],
                        'called_at' => now(),
                    ]);

                    $creditsToDebit = max(1, (int) ceil($result['duration_seconds'] / 60));
                    $walletService->debit(
                        $campaign->organization,
                        $creditsToDebit,
                        CallTransaction::class,
                        $callTx->id,
                        'call_debit',
                    );
                } else {
                    $contact->update([
                        'status' => ContactStatus::from($result['outcome']),
                    ]);
                }
            }
        }

        $campaign->refresh();
        if ($campaign->status !== CampaignStatus::Running) {
            return;
        }

        $hasRemaining = CampaignContact::query()
            ->where('campaign_id', $campaign->id)
            ->whereIn('status', [
                ContactStatus::Pending->value,
                ContactStatus::Dialing->value,
                ContactStatus::InProgress->value,
            ])
            ->exists();

        if (! $hasRemaining) {
            $campaign->update([
                'status' => CampaignStatus::Completed,
                'finished_at' => now(),
            ]);

            return;
        }

        self::dispatch($campaign->id)->delay(now()->addSeconds(2));
    }
}
