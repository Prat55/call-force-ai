<?php

declare(strict_types=1);

namespace Database\Factories;

use App\Enums\CampaignStatus;
use App\Models\Agent;
use App\Models\Campaign;
use App\Models\Organization;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Campaign>
 */
class CampaignFactory extends Factory
{
    protected $model = Campaign::class;

    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'organization_id' => Organization::factory(),
            'agent_id' => Agent::factory(),
            'from_number' => '+1'.fake()->numerify('##########'),
            'name' => ucfirst(fake()->word()).' Campaign',
            'status' => CampaignStatus::Draft,
            'total_contacts' => 0,
            'started_at' => null,
            'finished_at' => null,
        ];
    }
}
