<?php

declare(strict_types=1);

namespace App\Http\Resources;

use App\Models\Organization;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin Organization
 */
class OrganizationResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'slug' => $this->slug,
            'email' => $this->email,
            'status' => $this->status->value,
            'sms_enabled' => $this->sms_enabled,
            'call_transfer_enabled' => $this->call_transfer_enabled,
            'caller_memory_enabled' => $this->caller_memory_enabled,
            'concurrency_limit' => $this->concurrency_limit,
            'wallet_balance_credits' => $this->whenLoaded('wallet', fn () => $this->wallet->balance_credits ?? 0),
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
        ];
    }
}
