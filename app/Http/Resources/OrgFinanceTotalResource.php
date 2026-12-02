<?php

declare(strict_types=1);

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class OrgFinanceTotalResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        /** @var array<string, mixed> $row */
        $row = $this->resource;

        return [
            'organization_id' => $row['organization_id'],
            'organization_name' => $row['organization_name'],
            'calls_count' => $row['calls_count'],
            'total_duration_seconds' => $row['total_duration_seconds'],
            'revenue_cents' => $row['revenue_cents'],
            'cost_cents' => $row['cost_cents'],
            'profit_cents' => $row['profit_cents'],
            'margin_percent' => $row['margin_percent'],
        ];
    }
}
