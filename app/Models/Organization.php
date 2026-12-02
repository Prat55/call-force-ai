<?php

declare(strict_types=1);

namespace App\Models;

use App\Enums\OrgStatus;
use Database\Factories\OrganizationFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property string $name
 * @property string $slug
 * @property string $email
 * @property OrgStatus $status
 * @property bool $sms_enabled
 * @property bool $call_transfer_enabled
 * @property bool $caller_memory_enabled
 * @property int $concurrency_limit
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property Carbon|null $deleted_at
 * @property-read Wallet|null $wallet
 */
class Organization extends Model
{
    /** @use HasFactory<OrganizationFactory> */
    use HasFactory, SoftDeletes;

    /** @var list<string> */
    protected $fillable = [
        'name',
        'slug',
        'email',
        'status',
        'sms_enabled',
        'call_transfer_enabled',
        'caller_memory_enabled',
        'concurrency_limit',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'status' => OrgStatus::class,
            'sms_enabled' => 'boolean',
            'call_transfer_enabled' => 'boolean',
            'caller_memory_enabled' => 'boolean',
            'concurrency_limit' => 'integer',
        ];
    }

    /**
     * @return HasOne<Wallet, $this>
     */
    public function wallet(): HasOne
    {
        return $this->hasOne(Wallet::class);
    }

    /**
     * @return HasMany<Agent, $this>
     */
    public function agents(): HasMany
    {
        return $this->hasMany(Agent::class);
    }
}
