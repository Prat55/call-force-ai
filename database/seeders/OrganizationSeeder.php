<?php

declare(strict_types=1);

namespace Database\Seeders;

use App\Models\Organization;
use Illuminate\Database\Seeder;

class OrganizationSeeder extends Seeder
{
    public function run(): void
    {
        if (Organization::withTrashed()->count() >= 52) {
            return;
        }

        // 50 active/inactive organizations spread over the last 12 months (each auto-creates a wallet).
        $organizations = Organization::factory()->count(50)->create();

        foreach ($organizations as $org) {
            $createdAt = now()->subDays(random_int(0, 360))->subMinutes(random_int(0, 1440));
            $org->forceFill([
                'created_at' => $createdAt,
                'updated_at' => $createdAt,
            ])->saveQuietly();
        }

        // A few soft-deleted organizations for realistic archive/filtering.
        $deletedOrgs = Organization::factory()->count(3)->create();
        foreach ($deletedOrgs as $org) {
            $org->delete();
        }
    }
}
