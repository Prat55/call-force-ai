<?php

declare(strict_types=1);

namespace App\Models;

use App\Enums\AgentCallType;
use App\Enums\AgentDirection;
use App\Enums\AgentStatus;
use Database\Factories\AgentFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $organization_id
 * @property string $name
 * @property string $phone_number
 * @property string $voice
 * @property list<string> $languages
 * @property AgentDirection $direction
 * @property AgentCallType $call_type
 * @property AgentStatus $status
 * @property bool $transfer_enabled
 * @property string|null $transfer_number
 * @property string|null $transfer_conditions
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property Carbon|null $deleted_at
 * @property-read Organization $organization
 */
class Agent extends Model
{
    /** @use HasFactory<AgentFactory> */
    use HasFactory, SoftDeletes;

    /** @var list<string> */
    protected $fillable = [
        'organization_id',
        'name',
        'phone_number',
        'voice',
        'languages',
        'direction',
        'call_type',
        'status',
        'transfer_enabled',
        'transfer_number',
        'transfer_conditions',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'languages' => 'array',
            'direction' => AgentDirection::class,
            'call_type' => AgentCallType::class,
            'status' => AgentStatus::class,
            'transfer_enabled' => 'boolean',
        ];
    }

    /**
     * @return BelongsTo<Organization, $this>
     */
    public function organization(): BelongsTo
    {
        return $this->belongsTo(Organization::class);
    }
}
