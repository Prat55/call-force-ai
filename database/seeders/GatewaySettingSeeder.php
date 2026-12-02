<?php

declare(strict_types=1);

namespace Database\Seeders;

use App\Models\GatewaySetting;
use Illuminate\Database\Seeder;

class GatewaySettingSeeder extends Seeder
{
    public function run(): void
    {
        GatewaySetting::query()->firstOrCreate(
            ['provider' => 'stripe'],
            [
                'secret_key' => 'sk_test_placeholder_4242',
                'webhook_secret' => 'whsec_placeholder_4242',
                'mode' => 'test',
            ],
        );
    }
}
