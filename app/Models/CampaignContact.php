<?php

declare(strict_types=1);

namespace App\Models;

use App\Enums\ContactStatus;
use Database\Factories\CampaignContactFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $campaign_id
 * @property string $phone_e164
 * @property string|null $name
 * @property string|null $context
 * @property array<string, mixed>|null $custom_fields
 * @property ContactStatus $status
 * @property int $attempts
 * @property int $duration_seconds
 * @property Carbon|null $last_attempt_at
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property-read Campaign $campaign
 */
class CampaignContact extends Model
{
    /** @use HasFactory<CampaignContactFactory> */
    use HasFactory;

    /** @var list<string> */
    protected $fillable = [
        'campaign_id',
        'phone_e164',
        'name',
        'context',
        'custom_fields',
        'status',
        'attempts',
        'duration_seconds',
        'last_attempt_at',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'custom_fields' => 'array',
            'status' => ContactStatus::class,
            'attempts' => 'integer',
            'duration_seconds' => 'integer',
            'last_attempt_at' => 'datetime',
        ];
    }

    /**
     * @return BelongsTo<Campaign, $this>
     */
    public function campaign(): BelongsTo
    {
        return $this->belongsTo(Campaign::class);
    }
}
