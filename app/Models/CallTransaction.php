<?php

declare(strict_types=1);

namespace App\Models;

use Database\Factories\CallTransactionFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $organization_id
 * @property int $agent_id
 * @property int|null $campaign_id
 * @property int $duration_seconds
 * @property int $cost_cents
 * @property int $revenue_cents
 * @property Carbon $called_at
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property-read Organization $organization
 * @property-read Agent $agent
 */
class CallTransaction extends Model
{
    /** @use HasFactory<CallTransactionFactory> */
    use HasFactory;

    /** @var list<string> */
    protected $fillable = [
        'organization_id',
        'agent_id',
        'campaign_id',
        'duration_seconds',
        'cost_cents',
        'revenue_cents',
        'called_at',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'duration_seconds' => 'integer',
            'cost_cents' => 'integer',
            'revenue_cents' => 'integer',
            'called_at' => 'datetime',
        ];
    }

    /**
     * @return BelongsTo<Organization, $this>
     */
    public function organization(): BelongsTo
    {
        return $this->belongsTo(Organization::class);
    }

    /**
     * @return BelongsTo<Agent, $this>
     */
    public function agent(): BelongsTo
    {
        return $this->belongsTo(Agent::class);
    }

    public function profitCents(): int
    {
        return $this->revenue_cents - $this->cost_cents;
    }
}
