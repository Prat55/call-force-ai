<?php

declare(strict_types=1);

namespace Database\Factories;

use App\Enums\PackageStatus;
use App\Models\Package;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Package>
 */
class PackageFactory extends Factory
{
    protected $model = Package::class;

    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        $credits = fake()->randomElement([1000, 5000, 10000, 25000, 50000, 100000]);

        return [
            'name' => ucfirst(fake()->word()).' Pack',
            'price_cents' => $credits * 2,
            'credits' => $credits,
            'status' => PackageStatus::Active,
        ];
    }
}
