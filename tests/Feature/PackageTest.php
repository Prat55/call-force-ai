<?php

declare(strict_types=1);

use App\Enums\PackageStatus;
use App\Models\Package;
use App\Models\Payment;
use App\Models\User;
use Database\Seeders\RolesAndPermissionsSeeder;
use Database\Seeders\UserSeeder;

beforeEach(function () {
    $this->seed([RolesAndPermissionsSeeder::class, UserSeeder::class]);
});

test('super admin and finance can create, update, and delete packages and view purchase history', function (string $email) {
    $user = User::where('email', $email)->firstOrFail();
    $this->actingAs($user);

    $this->post(route('packages.store'), [
        'name' => 'Starter Pack',
        'price_cents' => 4900,
        'credits' => 2500,
        'status' => 'active',
    ])->assertRedirect();

    $package = Package::where('name', 'Starter Pack')->firstOrFail();

    Payment::factory()->for($package)->create();

    $this->get(route('packages.index'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->component('packages/index')
            ->has('packages.data', 1)
            ->has('purchases.data', 1)
        );

    $this->put(route('packages.update', $package), [
        'name' => 'Starter Pack Pro',
        'price_cents' => 5900,
        'credits' => 3000,
        'status' => 'inactive',
    ])->assertRedirect();

    expect($package->fresh()->name)->toBe('Starter Pack Pro')
        ->and($package->fresh()->price_cents)->toBe(5900)
        ->and($package->fresh()->status)->toBe(PackageStatus::Inactive);

    // Package with payments cannot be deleted
    $this->delete(route('packages.destroy', $package))->assertSessionHasErrors('package');

    $unused = Package::factory()->create();
    $this->delete(route('packages.destroy', $unused))->assertRedirect();
    expect(Package::find($unused->id))->toBeNull();
})->with([
    'superadmin@callforce.test',
    'finance@callforce.test',
]);

test('support can view packages without purchase history and receives 403 on package mutations', function () {
    $support = User::where('email', 'support@callforce.test')->firstOrFail();
    $package = Package::factory()->create();
    Payment::factory()->for($package)->create();

    $this->actingAs($support);

    $this->get(route('packages.index'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->component('packages/index')
            ->has('packages.data', 1)
            ->where('purchases', null)
        );

    $this->post(route('packages.store'), [
        'name' => 'Blocked',
        'price_cents' => 1000,
        'credits' => 500,
        'status' => 'active',
    ])->assertForbidden();

    $this->put(route('packages.update', $package), [
        'name' => 'Blocked',
        'price_cents' => 1000,
        'credits' => 500,
        'status' => 'active',
    ])->assertForbidden();

    $this->delete(route('packages.destroy', $package))->assertForbidden();
});
