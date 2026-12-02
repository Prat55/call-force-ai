<?php

declare(strict_types=1);

namespace App\Services;

use App\Models\Package;
use App\Models\Payment;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

class PackageService
{
    /**
     * @param  array<string, mixed>  $filters
     * @return LengthAwarePaginator<int, Package>
     */
    public function list(array $filters, int $perPage = 25): LengthAwarePaginator
    {
        $query = Package::query()->withCount('payments');

        if (! empty($filters['search']) && is_string($filters['search'])) {
            $search = trim($filters['search']);
            $query->where('name', 'like', "%{$search}%");
        }

        if (! empty($filters['status']) && is_string($filters['status'])) {
            $query->where('status', $filters['status']);
        }

        $allowedSorts = ['name', 'price_cents', 'credits', 'status', 'created_at'];
        $sort = is_string($filters['sort'] ?? null) && in_array($filters['sort'], $allowedSorts, true)
            ? $filters['sort']
            : 'price_cents';
        $direction = ($filters['direction'] ?? 'asc') === 'desc' ? 'desc' : 'asc';

        return $query->orderBy($sort, $direction)
            ->paginate($perPage)
            ->withQueryString();
    }

    /**
     * @return LengthAwarePaginator<int, Payment>
     */
    public function purchaseHistory(int $perPage = 25): LengthAwarePaginator
    {
        return Payment::query()
            ->with(['organization:id,name', 'package:id,name'])
            ->latest('id')
            ->paginate($perPage, ['*'], 'purchases_page')
            ->withQueryString();
    }

    /**
     * @param  array<string, mixed>  $data
     */
    public function create(array $data): Package
    {
        return Package::query()->create([
            'name' => $data['name'],
            'price_cents' => (int) $data['price_cents'],
            'credits' => (int) $data['credits'],
            'status' => $data['status'],
        ]);
    }

    /**
     * @param  array<string, mixed>  $data
     */
    public function update(Package $package, array $data): Package
    {
        $package->update([
            'name' => $data['name'],
            'price_cents' => (int) $data['price_cents'],
            'credits' => (int) $data['credits'],
            'status' => $data['status'],
        ]);

        return $package;
    }
}
