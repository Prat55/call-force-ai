<?php

declare(strict_types=1);

use App\Enums\OrgStatus;
use App\Models\Organization;
use App\Models\User;
use Database\Seeders\RolesAndPermissionsSeeder;
use Database\Seeders\UserSeeder;

beforeEach(function () {
    $this->seed([RolesAndPermissionsSeeder::class, UserSeeder::class]);
});

test('super admin can create, update, view, export, bulk update, and delete organizations', function () {
    $superAdmin = User::where('email', 'superadmin@callforce.test')->firstOrFail();
    $this->actingAs($superAdmin);

    $this->post(route('organizations.store'), [
        'name' => 'Acme Voice Corp',
        'email' => 'ops@acme.test',
        'status' => 'active',
        'sms_enabled' => true,
        'call_transfer_enabled' => false,
        'caller_memory_enabled' => true,
        'concurrency_limit' => 5,
    ])->assertRedirect();

    $org = Organization::where('email', 'ops@acme.test')->firstOrFail();
    expect($org->wallet)->not->toBeNull()
        ->and($org->wallet->balance_credits)->toBe(0);

    $this->get(route('organizations.index'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->component('organizations/index')
            ->has('organizations.data', 1)
        );

    $this->get(route('organizations.show', $org))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->component('organizations/show')
            ->where('organization.id', $org->id)
        );

    $this->put(route('organizations.update', $org), [
        'name' => 'Acme Voice Updated',
        'slug' => $org->slug,
        'email' => 'ops@acme.test',
        'status' => 'inactive',
        'sms_enabled' => false,
        'call_transfer_enabled' => true,
        'caller_memory_enabled' => false,
        'concurrency_limit' => 8,
    ])->assertRedirect();

    expect($org->fresh()->status)->toBe(OrgStatus::Inactive)
        ->and($org->fresh()->concurrency_limit)->toBe(8);

    $this->post(route('organizations.bulk'), [
        'action' => 'activate',
        'ids' => [$org->id],
    ])->assertRedirect();

    expect($org->fresh()->status)->toBe(OrgStatus::Active);

    $csvResponse = $this->get(route('organizations.export'));
    $csvResponse->assertOk();
    expect($csvResponse->headers->get('content-type'))->toContain('text/csv');

    $this->delete(route('organizations.destroy', $org))
        ->assertRedirect(route('organizations.index'));

    expect($org->fresh()->deleted_at)->not->toBeNull();
});

test('support can manage organizations but cannot delete or export', function () {
    $support = User::where('email', 'support@callforce.test')->firstOrFail();
    $org = Organization::factory()->create();

    $this->actingAs($support);

    $this->get(route('organizations.index'))->assertOk();
    $this->post(route('organizations.store'), [
        'name' => 'Support Created Org',
        'email' => 'support-org@test.com',
        'status' => 'active',
        'concurrency_limit' => 3,
    ])->assertRedirect();

    $this->post(route('organizations.bulk'), [
        'action' => 'deactivate',
        'ids' => [$org->id],
    ])->assertRedirect();

    $this->post(route('organizations.bulk'), [
        'action' => 'delete',
        'ids' => [$org->id],
    ])->assertForbidden();

    $this->delete(route('organizations.destroy', $org))->assertForbidden();
    $this->get(route('organizations.export'))->assertForbidden();
});

test('finance can view and export organizations but cannot create, update, bulk edit, or delete', function () {
    $finance = User::where('email', 'finance@callforce.test')->firstOrFail();
    $org = Organization::factory()->create();

    $this->actingAs($finance);

    $this->get(route('organizations.index'))->assertOk();
    $this->get(route('organizations.show', $org))->assertOk();
    $this->get(route('organizations.export'))->assertOk();

    $this->post(route('organizations.store'), [
        'name' => 'Blocked Org',
        'email' => 'blocked@test.com',
        'status' => 'active',
        'concurrency_limit' => 3,
    ])->assertForbidden();

    $this->put(route('organizations.update', $org), [
        'name' => 'Blocked Update',
        'slug' => $org->slug,
        'email' => $org->email,
        'status' => 'inactive',
        'concurrency_limit' => 3,
    ])->assertForbidden();

    $this->post(route('organizations.bulk'), [
        'action' => 'activate',
        'ids' => [$org->id],
    ])->assertForbidden();

    $this->delete(route('organizations.destroy', $org))->assertForbidden();
});

test('organizations index filters by search and status', function () {
    $superAdmin = User::where('email', 'superadmin@callforce.test')->firstOrFail();
    Organization::factory()->create(['name' => 'Alpha Telecom', 'status' => OrgStatus::Active]);
    Organization::factory()->create(['name' => 'Beta Health', 'status' => OrgStatus::Inactive]);

    $this->actingAs($superAdmin)
        ->get(route('organizations.index', ['search' => 'Alpha', 'status' => 'active']))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->has('organizations.data', 1)
            ->where('organizations.data.0.name', 'Alpha Telecom')
        );
});
