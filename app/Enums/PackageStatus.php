<?php

declare(strict_types=1);

namespace App\Enums;

enum PackageStatus: string
{
    case Active = 'active';
    case Inactive = 'inactive';
}
