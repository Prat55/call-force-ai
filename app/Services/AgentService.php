<?php

declare(strict_types=1);

namespace App\Services;

use App\Models\Agent;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;

class AgentService
{
    /**
     * @param  array<string, mixed>  $filters
     * @return LengthAwarePaginator<int, Agent>
     */
    public function list(array $filters, int $perPage = 25): LengthAwarePaginator
    {
        $query = Agent::query()->with('organization:id,name');

        if (! empty($filters['search']) && is_string($filters['search'])) {
            $search = trim($filters['search']);
            $query->where(function (Builder $q) use ($search): void {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('phone_number', 'like', "%{$search}%")
                    ->orWhere('voice', 'like', "%{$search}%");
            });
        }

        if (! empty($filters['organization_id'])) {
            $query->where('organization_id', (int) $filters['organization_id']);
        }

        if (! empty($filters['status']) && is_string($filters['status'])) {
            $query->where('status', $filters['status']);
        }

        if (! empty($filters['direction']) && is_string($filters['direction'])) {
            $query->where('direction', $filters['direction']);
        }

        if (! empty($filters['call_type']) && is_string($filters['call_type'])) {
            $query->where('call_type', $filters['call_type']);
        }

        $allowedSorts = ['name', 'status', 'direction', 'call_type', 'created_at'];
        $sort = is_string($filters['sort'] ?? null) && in_array($filters['sort'], $allowedSorts, true)
            ? $filters['sort']
            : 'created_at';
        $directionOrder = ($filters['direction_order'] ?? 'desc') === 'asc' ? 'asc' : 'desc';

        return $query->orderBy($sort, $directionOrder)
            ->paginate($perPage)
            ->withQueryString();
    }

    /**
     * @param  array<string, mixed>  $data
     */
    public function create(array $data): Agent
    {
        $transferEnabled = (bool) ($data['transfer_enabled'] ?? false);

        return Agent::query()->create([
            'organization_id' => (int) $data['organization_id'],
            'name' => $data['name'],
            'phone_number' => $data['phone_number'],
            'voice' => $data['voice'],
            'languages' => $data['languages'],
            'direction' => $data['direction'],
            'call_type' => $data['call_type'],
            'status' => $data['status'],
            'transfer_enabled' => $transferEnabled,
            'transfer_number' => $transferEnabled ? ($data['transfer_number'] ?? null) : null,
            'transfer_conditions' => $transferEnabled ? ($data['transfer_conditions'] ?? null) : null,
        ]);
    }

    /**
     * @param  array<string, mixed>  $data
     */
    public function update(Agent $agent, array $data): Agent
    {
        $transferEnabled = (bool) ($data['transfer_enabled'] ?? false);

        $agent->update([
            'organization_id' => (int) $data['organization_id'],
            'name' => $data['name'],
            'phone_number' => $data['phone_number'],
            'voice' => $data['voice'],
            'languages' => $data['languages'],
            'direction' => $data['direction'],
            'call_type' => $data['call_type'],
            'status' => $data['status'],
            'transfer_enabled' => $transferEnabled,
            'transfer_number' => $transferEnabled ? ($data['transfer_number'] ?? null) : null,
            'transfer_conditions' => $transferEnabled ? ($data['transfer_conditions'] ?? null) : null,
        ]);

        return $agent;
    }
}
