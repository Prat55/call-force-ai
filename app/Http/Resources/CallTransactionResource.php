<?php

declare(strict_types=1);

namespace App\Http\Resources;

use App\Models\CallTransaction;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin CallTransaction
 */
class CallTransactionResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'organization_id' => $this->organization_id,
            'organization_name' => $this->whenLoaded('organization', fn () => $this->organization->name),
            'agent_id' => $this->agent_id,
            'agent_name' => $this->whenLoaded('agent', fn () => $this->agent->name),
            'campaign_id' => $this->campaign_id,
            'duration_seconds' => $this->duration_seconds,
            'cost_cents' => $this->cost_cents,
            'revenue_cents' => $this->revenue_cents,
            'profit_cents' => $this->profitCents(),
            'called_at' => $this->called_at->toIso8601String(),
        ];
    }
}
