<?php

declare(strict_types=1);

namespace App\Policies;

use App\Models\Agent;
use App\Models\User;

class AgentPolicy
{
    public function viewAny(User $user): bool
    {
        return $user->can('agents.view');
    }

    public function view(User $user, Agent $agent): bool
    {
        return $user->can('agents.view');
    }

    public function create(User $user): bool
    {
        return $user->can('agents.manage');
    }

    public function update(User $user, Agent $agent): bool
    {
        return $user->can('agents.manage');
    }

    public function delete(User $user, Agent $agent): bool
    {
        return $user->can('agents.manage');
    }
}
