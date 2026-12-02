<?php

declare(strict_types=1);

namespace Database\Seeders;

use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        fake()->seed(1234);

        $this->call([
            RolesAndPermissionsSeeder::class,
            UserSeeder::class,
            PackageSeeder::class,
            GatewaySettingSeeder::class,
            OrganizationSeeder::class,
            AgentSeeder::class,
            PaymentSeeder::class,
            CallTransactionSeeder::class,
            CampaignSeeder::class,
        ]);
    }
}
