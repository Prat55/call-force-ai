<?php

declare(strict_types=1);

namespace Database\Factories;

use App\Enums\OrgStatus;
use App\Models\Organization;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<Organization>
 */
class OrganizationFactory extends Factory
{
    protected $model = Organization::class;

    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        $name = fake()->unique()->company();

        return [
            'name' => $name,
            'slug' => Str::slug($name).'-'.fake()->unique()->numerify('###'),
            'email' => fake()->unique()->companyEmail(),
            'status' => fake()->randomElement([OrgStatus::Active, OrgStatus::Active, OrgStatus::Inactive]),
            'sms_enabled' => fake()->boolean(60),
            'call_transfer_enabled' => fake()->boolean(50),
            'caller_memory_enabled' => fake()->boolean(40),
            'concurrency_limit' => fake()->numberBetween(2, 10),
        ];
    }

    public function configure(): static
    {
        return $this->afterCreating(function (Organization $organization): void {
            $organization->wallet()->firstOrCreate([], [
                'balance_credits' => 0,
            ]);
        });
    }
}
