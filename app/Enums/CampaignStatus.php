<?php

declare(strict_types=1);

namespace App\Enums;

enum CampaignStatus: string
{
    case Draft = 'draft';
    case Queued = 'queued';
    case Running = 'running';
    case Paused = 'paused';
    case Stopped = 'stopped';
    case Completed = 'completed';

    public function isActive(): bool
    {
        return in_array($this, [self::Queued, self::Running, self::Paused], true);
    }
}
