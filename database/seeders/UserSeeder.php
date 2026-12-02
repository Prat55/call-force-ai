<?php

declare(strict_types=1);

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;

class UserSeeder extends Seeder
{
    public function run(): void
    {
        $accounts = [
            [
                'name' => 'Super Admin',
                'email' => 'superadmin@callforce.test',
                'role' => 'Super Admin',
            ],
            [
                'name' => 'Finance Staff',
                'email' => 'finance@callforce.test',
                'role' => 'Finance',
            ],
            [
                'name' => 'Support Staff',
                'email' => 'support@callforce.test',
                'role' => 'Support',
            ],
        ];

        foreach ($accounts as $account) {
            $user = User::query()->updateOrCreate(
                ['email' => $account['email']],
                [
                    'name' => $account['name'],
                    'password' => 'password',
                    'email_verified_at' => now(),
                ],
            );

            $user->syncRoles([$account['role']]);
        }
    }
}
