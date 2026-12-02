<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property string $provider
 * @property string|null $secret_key
 * @property string|null $webhook_secret
 * @property string $mode
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
class GatewaySetting extends Model
{
    /** @var list<string> */
    protected $fillable = [
        'provider',
        'secret_key',
        'webhook_secret',
        'mode',
    ];

    /** @var list<string> */
    protected $hidden = [
        'secret_key',
        'webhook_secret',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'secret_key' => 'encrypted',
            'webhook_secret' => 'encrypted',
        ];
    }

    public function maskedSecretKey(): ?string
    {
        return $this->maskKey($this->secret_key);
    }

    public function maskedWebhookSecret(): ?string
    {
        return $this->maskKey($this->webhook_secret);
    }

    protected function maskKey(?string $value): ?string
    {
        if ($value === null || $value === '') {
            return null;
        }

        $prefixEnd = strrpos($value, '_');
        $prefix = $prefixEnd !== false ? substr($value, 0, min($prefixEnd + 1, 10)) : '';
        $lastFour = strlen($value) > 4 ? substr($value, -4) : $value;

        return $prefix.'••••••••'.$lastFour;
    }
}
