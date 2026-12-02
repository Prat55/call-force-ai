<?php

declare(strict_types=1);

namespace Database\Factories;

use App\Enums\AgentCallType;
use App\Enums\AgentDirection;
use App\Enums\AgentStatus;
use App\Models\Agent;
use App\Models\Organization;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Agent>
 */
class AgentFactory extends Factory
{
    protected $model = Agent::class;

    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        $transferEnabled = fake()->boolean(35);

        return [
            'organization_id' => Organization::factory(),
            'name' => fake()->firstName().' AI',
            'phone_number' => '+1'.fake()->unique()->numerify('##########'),
            'voice' => fake()->randomElement(['alloy', 'echo', 'nova', 'shimmer', 'onyx']),
            'languages' => fake()->randomElements(['en-US', 'en-GB', 'es-ES', 'fr-FR', 'de-DE'], fake()->numberBetween(1, 2)),
            'direction' => fake()->randomElement([AgentDirection::Inbound, AgentDirection::Outbound]),
            'call_type' => fake()->randomElement([AgentCallType::Sip, AgentCallType::Web]),
            'status' => fake()->randomElement([AgentStatus::Active, AgentStatus::Active, AgentStatus::Inactive]),
            'transfer_enabled' => $transferEnabled,
            'transfer_number' => $transferEnabled ? '+1'.fake()->numerify('##########') : null,
            'transfer_conditions' => $transferEnabled ? 'Transfer when caller asks for a human representative.' : null,
        ];
    }
}
