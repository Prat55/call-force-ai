<?php

declare(strict_types=1);

use App\Enums\AgentStatus;
use App\Enums\OrgStatus;
use App\Models\Agent;
use App\Models\CallTransaction;
use App\Models\Organization;
use App\Models\User;
use Database\Seeders\RolesAndPermissionsSeeder;
use Database\Seeders\UserSeeder;

test('guests are redirected to the login page', function () {
    $response = $this->get(route('dashboard'));
    $response->assertRedirect(route('login'));
});

test('authenticated users without dashboard permission receive 403', function () {
    $this->seed([RolesAndPermissionsSeeder::class, UserSeeder::class]);

    $user = User::factory()->create();
    $this->actingAs($user);

    $response = $this->get(route('dashboard'));
    $response->assertForbidden();
});

test('dashboard returns accurate stat cards and monthly revenue vs cost series', function () {
    $this->seed([RolesAndPermissionsSeeder::class, UserSeeder::class]);
    $superAdmin = User::where('email', 'superadmin@callforce.test')->firstOrFail();

    $activeOrg = Organization::factory()->create(['status' => OrgStatus::Active]);
    Organization::factory()->create(['status' => OrgStatus::Inactive]);

    $activeAgent = Agent::factory()->for($activeOrg)->create(['status' => AgentStatus::Active]);
    Agent::factory()->for($activeOrg)->create(['status' => AgentStatus::Inactive]);

    CallTransaction::factory()->for($activeOrg)->for($activeAgent)->create([
        'revenue_cents' => 2500,
        'cost_cents' => 1000,
        'called_at' => now(),
    ]);

    CallTransaction::factory()->for($activeOrg)->for($activeAgent)->create([
        'revenue_cents' => 1500,
        'cost_cents' => 500,
        'called_at' => now()->subMonth(),
    ]);

    $this->actingAs($superAdmin)
        ->get(route('dashboard'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->component('dashboard')
            ->where('stats.active_organizations', 1)
            ->where('stats.inactive_organizations', 1)
            ->where('stats.active_agents', 1)
            ->where('stats.calls_this_month', 1)
            ->where('stats.revenue_cents_this_month', 2500)
            ->where('stats.cost_cents_this_month', 1000)
            ->where('stats.profit_cents_this_month', 1500)
            ->has('monthly_series', 2)
        );
});
