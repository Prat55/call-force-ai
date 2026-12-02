<?php

declare(strict_types=1);

namespace App\Http\Resources;

use App\Models\CampaignContact;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin CampaignContact
 */
class CampaignContactResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'phone_e164' => $this->phone_e164,
            'name' => $this->name,
            'context' => $this->context,
            'custom_fields' => $this->custom_fields,
            'status' => $this->status->value,
            'attempts' => $this->attempts,
            'duration_seconds' => $this->duration_seconds,
            'last_attempt_at' => $this->last_attempt_at?->toIso8601String(),
        ];
    }
}
