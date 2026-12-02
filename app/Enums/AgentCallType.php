<?php

declare(strict_types=1);

namespace App\Enums;

enum AgentCallType: string
{
    case Sip = 'sip';
    case Web = 'web';
}
