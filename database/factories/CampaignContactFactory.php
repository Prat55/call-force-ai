<?php

declare(strict_types=1);

namespace Database\Factories;

use App\Enums\ContactStatus;
use App\Models\Campaign;
use App\Models\CampaignContact;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<CampaignContact>
 */
class CampaignContactFactory extends Factory
{
    protected $model = CampaignContact::class;

    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'campaign_id' => Campaign::factory(),
            'phone_e164' => '+1'.fake()->unique()->numerify('##########'),
            'name' => fake()->name(),
            'context' => fake()->sentence(),
            'custom_fields' => null,
            'status' => ContactStatus::Pending,
            'attempts' => 0,
            'duration_seconds' => 0,
            'last_attempt_at' => null,
        ];
    }
}
