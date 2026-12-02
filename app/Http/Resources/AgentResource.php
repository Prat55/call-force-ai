<?php

declare(strict_types=1);

namespace App\Http\Resources;

use App\Models\Agent;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin Agent
 */
class AgentResource extends JsonResource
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
            'name' => $this->name,
            'phone_number' => $this->phone_number,
            'voice' => $this->voice,
            'languages' => $this->languages,
            'direction' => $this->direction->value,
            'call_type' => $this->call_type->value,
            'status' => $this->status->value,
            'transfer_enabled' => $this->transfer_enabled,
            'transfer_number' => $this->transfer_number,
            'transfer_conditions' => $this->transfer_conditions,
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
        ];
    }
}
