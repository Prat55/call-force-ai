<?php

declare(strict_types=1);

namespace Database\Seeders;

use App\Models\Agent;
use App\Models\Organization;
use Illuminate\Database\Seeder;

class AgentSeeder extends Seeder
{
    public function run(): void
    {
        if (Agent::query()->count() >= 200) {
            return;
        }

        $organizations = Organization::query()->get();
        if ($organizations->isEmpty()) {
            return;
        }

        foreach ($organizations as $organization) {
            Agent::factory()->count(4)->for($organization)->create();
        }
    }
}
