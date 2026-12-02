<?php

declare(strict_types=1);

namespace Database\Seeders;

use App\Models\Agent;
use App\Models\Organization;
use Illuminate\Database\Seeder;

class DemoOrgAndAgentSeeder extends Seeder
{
    public function run(): void
    {
        if (Organization::query()->count() >= 50) {
            return;
        }

        $neededOrgs = max(0, 50 - Organization::query()->count());
        $organizations = Organization::factory()->count($neededOrgs)->create();

        // Spread 200+ agents across the 50 organizations (4 agents each = 200).
        if (Agent::query()->count() < 200) {
            foreach ($organizations as $organization) {
                Agent::factory()->count(4)->for($organization)->create();
            }
        }
    }
}
