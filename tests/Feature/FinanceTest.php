<?php

declare(strict_types=1);

use App\Models\Agent;
use App\Models\CallTransaction;
use App\Models\Organization;
use App\Models\User;
use Database\Seeders\RolesAndPermissionsSeeder;
use Database\Seeders\UserSeeder;

beforeEach(function () {
    $this->seed([RolesAndPermissionsSeeder::class, UserSeeder::class]);
});

test('finance totals calculate exact per-org revenue, cost, profit, and margin including a loss-making org', function () {
    $finance = User::where('email', 'finance@callforce.test')->firstOrFail();

    $profitOrg = Organization::factory()->create(['name' => 'Profitable Co']);
    $profitAgent = Agent::factory()->for($profitOrg)->create();

    $lossOrg = Organization::factory()->create(['name' => 'Loss Making Co']);
    $lossAgent = Agent::factory()->for($lossOrg)->create();

    // Profitable Co: revenue 1000 + 2000 = 3000, cost 400 + 800 = 1200, profit = 1800, margin = 60.0%
    CallTransaction::factory()->for($profitOrg)->for($profitAgent)->create([
        'revenue_cents' => 1000,
        'cost_cents' => 400,
        'called_at' => now()->subDay(),
    ]);
    CallTransaction::factory()->for($profitOrg)->for($profitAgent)->create([
        'revenue_cents' => 2000,
        'cost_cents' => 800,
        'called_at' => now(),
    ]);

    // Loss Making Co: revenue 1000, cost 1500, profit = -500, margin = -50.0%
    CallTransaction::factory()->for($lossOrg)->for($lossAgent)->create([
        'revenue_cents' => 1000,
        'cost_cents' => 1500,
        'called_at' => now(),
    ]);

    $this->actingAs($finance)
        ->get(route('finance.index'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->component('finance/index')
            ->has('ledger.data', 3)
            ->has('orgTotals.data', 2)
            ->where('orgTotals.meta.total', 2)
            ->has('orgTotals.links')
            ->where('orgTotals.data.0.organization_name', 'Profitable Co')
            ->where('orgTotals.data.0.revenue_cents', 3000)
            ->where('orgTotals.data.0.cost_cents', 1200)
            ->where('orgTotals.data.0.profit_cents', 1800)
            ->where('orgTotals.data.0.margin_percent', 60)
            ->where('orgTotals.data.1.organization_name', 'Loss Making Co')
            ->where('orgTotals.data.1.revenue_cents', 1000)
            ->where('orgTotals.data.1.cost_cents', 1500)
            ->where('orgTotals.data.1.profit_cents', -500)
            ->where('orgTotals.data.1.margin_percent', -50)
        );

    // Loss-only filter
    $this->actingAs($finance)
        ->get(route('finance.index', ['profit_filter' => 'loss']))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->has('ledger.data', 1)
            ->has('orgTotals.data', 1)
            ->where('orgTotals.data.0.organization_name', 'Loss Making Co')
        );
});

test('finance csv export streams both ledger and org totals', function () {
    $superAdmin = User::where('email', 'superadmin@callforce.test')->firstOrFail();
    $org = Organization::factory()->create();
    $agent = Agent::factory()->for($org)->create();
    CallTransaction::factory()->for($org)->for($agent)->create();

    $this->actingAs($superAdmin);

    $ledgerCsv = $this->get(route('finance.export', ['tab' => 'ledger']));
    $ledgerCsv->assertOk();
    expect($ledgerCsv->headers->get('content-type'))->toContain('text/csv');

    $totalsCsv = $this->get(route('finance.export', ['tab' => 'totals']));
    $totalsCsv->assertOk();
    expect($totalsCsv->headers->get('content-type'))->toContain('text/csv');
});

test('support role receives 403 on finance routes', function () {
    $support = User::where('email', 'support@callforce.test')->firstOrFail();

    $this->actingAs($support);

    $this->get(route('finance.index'))->assertForbidden();
    $this->get(route('finance.export'))->assertForbidden();
});
