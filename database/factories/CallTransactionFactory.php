<?php

declare(strict_types=1);

namespace Database\Factories;

use App\Models\Agent;
use App\Models\CallTransaction;
use App\Models\Organization;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<CallTransaction>
 */
class CallTransactionFactory extends Factory
{
    protected $model = CallTransaction::class;

    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        $duration = fake()->numberBetween(15, 600);
        $cost = $duration * 2;
        $revenue = $duration * 5;

        return [
            'organization_id' => Organization::factory(),
            'agent_id' => Agent::factory(),
            'campaign_id' => null,
            'duration_seconds' => $duration,
            'cost_cents' => $cost,
            'revenue_cents' => $revenue,
            'called_at' => fake()->dateTimeBetween('-6 months', 'now'),
        ];
    }
}
