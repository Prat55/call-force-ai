<?php

declare(strict_types=1);

namespace App\Enums;

enum ContactStatus: string
{
    case Pending = 'pending';
    case Dialing = 'dialing';
    case InProgress = 'in_progress';
    case Ended = 'ended';
    case Declined = 'declined';
    case Unanswered = 'unanswered';
    case Failed = 'failed';
    case Cancelled = 'cancelled';
}
