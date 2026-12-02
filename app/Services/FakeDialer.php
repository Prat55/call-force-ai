<?php

declare(strict_types=1);

namespace App\Services;

use App\Models\CampaignContact;

class FakeDialer
{
    /**
     * @return array{outcome: string, duration_seconds: int, cost_cents: int, revenue_cents: int}
     */
    public function dial(CampaignContact $contact): array
    {
        $roll = random_int(1, 100);

        $outcome = match (true) {
            $roll <= 65 => 'answered',
            $roll <= 80 => 'declined',
            $roll <= 95 => 'unanswered',
            default => 'failed',
        };

        if ($outcome !== 'answered') {
            return [
                'outcome' => $outcome,
                'duration_seconds' => 0,
                'cost_cents' => 0,
                'revenue_cents' => 0,
            ];
        }

        $duration = random_int(20, 300);
        $costCents = $duration * 2;
        $revenueCents = $duration * 5;

        return [
            'outcome' => 'answered',
            'duration_seconds' => $duration,
            'cost_cents' => $costCents,
            'revenue_cents' => $revenueCents,
        ];
    }
}
