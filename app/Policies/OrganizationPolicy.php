<?php

declare(strict_types=1);

namespace App\Policies;

use App\Models\Organization;
use App\Models\User;

class OrganizationPolicy
{
    public function viewAny(User $user): bool
    {
        return $user->can('organizations.view');
    }

    public function view(User $user, Organization $organization): bool
    {
        return $user->can('organizations.view');
    }

    public function create(User $user): bool
    {
        return $user->can('organizations.manage');
    }

    public function update(User $user, Organization $organization): bool
    {
        return $user->can('organizations.manage');
    }

    public function delete(User $user, Organization $organization): bool
    {
        return $user->can('organizations.delete');
    }

    public function export(User $user): bool
    {
        return $user->can('organizations.export');
    }
}
