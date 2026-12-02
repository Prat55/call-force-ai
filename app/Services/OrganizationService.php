<?php

declare(strict_types=1);

namespace App\Services;

use App\Enums\OrgStatus;
use App\Models\Organization;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Symfony\Component\HttpFoundation\StreamedResponse;

class OrganizationService
{
    /**
     * @param  array<string, mixed>  $filters
     * @return Builder<Organization>
     */
    public function filteredQuery(array $filters): Builder
    {
        $query = Organization::query()->with('wallet');

        if (! empty($filters['search']) && is_string($filters['search'])) {
            $search = trim($filters['search']);
            $query->where(function (Builder $q) use ($search): void {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('email', 'like', "%{$search}%")
                    ->orWhere('slug', 'like', "%{$search}%");
            });
        }

        if (! empty($filters['status']) && is_string($filters['status'])) {
            $query->where('status', $filters['status']);
        }

        if (! empty($filters['date_from']) && is_string($filters['date_from'])) {
            $query->whereDate('created_at', '>=', $filters['date_from']);
        }

        if (! empty($filters['date_to']) && is_string($filters['date_to'])) {
            $query->whereDate('created_at', '<=', $filters['date_to']);
        }

        foreach (['sms_enabled', 'call_transfer_enabled', 'caller_memory_enabled'] as $flag) {
            if (isset($filters[$flag]) && $filters[$flag] !== '') {
                $query->where($flag, filter_var($filters[$flag], FILTER_VALIDATE_BOOLEAN));
            }
        }

        $allowedSorts = ['name', 'status', 'concurrency_limit', 'created_at'];
        $sort = is_string($filters['sort'] ?? null) && in_array($filters['sort'], $allowedSorts, true)
            ? $filters['sort']
            : 'created_at';
        $direction = ($filters['direction'] ?? 'desc') === 'asc' ? 'asc' : 'desc';

        return $query->orderBy($sort, $direction);
    }

    /**
     * @param  array<string, mixed>  $filters
     * @return LengthAwarePaginator<int, Organization>
     */
    public function list(array $filters, int $perPage = 25): LengthAwarePaginator
    {
        return $this->filteredQuery($filters)
            ->paginate($perPage)
            ->withQueryString();
    }

    /**
     * @param  array<string, mixed>  $data
     */
    public function create(array $data): Organization
    {
        return DB::transaction(function () use ($data): Organization {
            $slug = ! empty($data['slug']) && is_string($data['slug'])
                ? $data['slug']
                : $this->uniqueSlug((string) $data['name']);

            $organization = Organization::query()->create([
                'name' => $data['name'],
                'slug' => $slug,
                'email' => $data['email'],
                'status' => $data['status'],
                'sms_enabled' => (bool) ($data['sms_enabled'] ?? false),
                'call_transfer_enabled' => (bool) ($data['call_transfer_enabled'] ?? false),
                'caller_memory_enabled' => (bool) ($data['caller_memory_enabled'] ?? false),
                'concurrency_limit' => (int) ($data['concurrency_limit'] ?? 3),
            ]);

            $organization->wallet()->create([
                'balance_credits' => 0,
            ]);

            return $organization->load('wallet');
        });
    }

    /**
     * @param  array<string, mixed>  $data
     */
    public function update(Organization $organization, array $data): Organization
    {
        $organization->update([
            'name' => $data['name'],
            'slug' => $data['slug'],
            'email' => $data['email'],
            'status' => $data['status'],
            'sms_enabled' => (bool) ($data['sms_enabled'] ?? false),
            'call_transfer_enabled' => (bool) ($data['call_transfer_enabled'] ?? false),
            'caller_memory_enabled' => (bool) ($data['caller_memory_enabled'] ?? false),
            'concurrency_limit' => (int) $data['concurrency_limit'],
        ]);

        return $organization->load('wallet');
    }

    /**
     * @param  list<int>  $ids
     */
    public function bulkAction(string $action, array $ids): int
    {
        return match ($action) {
            'activate' => Organization::query()->whereIn('id', $ids)->update(['status' => OrgStatus::Active->value]),
            'deactivate' => Organization::query()->whereIn('id', $ids)->update(['status' => OrgStatus::Inactive->value]),
            'delete' => (int) Organization::query()->whereIn('id', $ids)->delete(),
            default => 0,
        };
    }

    /**
     * @param  array<string, mixed>  $filters
     */
    public function streamCsv(array $filters): StreamedResponse
    {
        $filename = 'organizations-'.now()->format('Y-m-d-His').'.csv';

        return response()->streamDownload(function () use ($filters): void {
            $handle = fopen('php://output', 'w');
            if ($handle === false) {
                return;
            }

            fputcsv($handle, [
                'ID',
                'Name',
                'Slug',
                'Email',
                'Status',
                'SMS Enabled',
                'Call Transfer Enabled',
                'Caller Memory Enabled',
                'Concurrency Limit',
                'Wallet Credits',
                'Created At',
            ]);

            $this->filteredQuery($filters)->chunkById(500, function ($organizations) use ($handle): void {
                foreach ($organizations as $org) {
                    fputcsv($handle, [
                        $org->id,
                        $org->name,
                        $org->slug,
                        $org->email,
                        $org->status->value,
                        $org->sms_enabled ? 'Yes' : 'No',
                        $org->call_transfer_enabled ? 'Yes' : 'No',
                        $org->caller_memory_enabled ? 'Yes' : 'No',
                        $org->concurrency_limit,
                        $org->wallet->balance_credits ?? 0,
                        $org->created_at?->toIso8601String() ?? '',
                    ]);
                }
            });

            fclose($handle);
        }, $filename, [
            'Content-Type' => 'text/csv; charset=UTF-8',
        ]);
    }

    protected function uniqueSlug(string $name): string
    {
        $base = Str::slug($name) ?: 'organization';
        $slug = $base;
        $counter = 1;

        while (Organization::withTrashed()->where('slug', $slug)->exists()) {
            $slug = "{$base}-{$counter}";
            $counter++;
        }

        return $slug;
    }
}
