<?php

declare(strict_types=1);

namespace Database\Seeders;

use App\Enums\PackageStatus;
use App\Models\Package;
use Illuminate\Database\Seeder;

class PackageSeeder extends Seeder
{
    public function run(): void
    {
        $packages = [
            ['name' => 'Starter 1K', 'price_cents' => 1900, 'credits' => 1000, 'status' => PackageStatus::Active],
            ['name' => 'Growth 5K', 'price_cents' => 7900, 'credits' => 5000, 'status' => PackageStatus::Active],
            ['name' => 'Scale 15K', 'price_cents' => 19900, 'credits' => 15000, 'status' => PackageStatus::Active],
            ['name' => 'Business 50K', 'price_cents' => 59900, 'credits' => 50000, 'status' => PackageStatus::Active],
            ['name' => 'Enterprise 150K', 'price_cents' => 149900, 'credits' => 150000, 'status' => PackageStatus::Active],
            ['name' => 'Legacy 500', 'price_cents' => 900, 'credits' => 500, 'status' => PackageStatus::Inactive],
        ];

        foreach ($packages as $package) {
            Package::query()->firstOrCreate(
                ['name' => $package['name']],
                $package,
            );
        }
    }
}
