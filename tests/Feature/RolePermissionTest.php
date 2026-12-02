<?php

declare(strict_types=1);

use App\Models\User;
use Database\Seeders\RolesAndPermissionsSeeder;
use Database\Seeders\UserSeeder;

beforeEach(function () {
    $this->seed([RolesAndPermissionsSeeder::class, UserSeeder::class]);
});

test('seeded staff accounts exist with expected roles', function () {
    $superAdmin = User::where('email', 'superadmin@callforce.test')->firstOrFail();
    $finance = User::where('email', 'finance@callforce.test')->firstOrFail();
    $support = User::where('email', 'support@callforce.test')->firstOrFail();

    expect($superAdmin->hasRole('Super Admin'))->toBeTrue()
        ->and($finance->hasRole('Finance'))->toBeTrue()
        ->and($support->hasRole('Support'))->toBeTrue();
});

test('super admin has every permission', function () {
    $superAdmin = User::where('email', 'superadmin@callforce.test')->firstOrFail();

    foreach (RolesAndPermissionsSeeder::PERMISSIONS as $permission) {
        expect($superAdmin->can($permission))->toBeTrue();
    }
});

test('finance role has only finance, package, payment view, and org view/export permissions', function () {
    $finance = User::where('email', 'finance@callforce.test')->firstOrFail();

    $allowed = [
        'dashboard.view',
        'organizations.view',
        'organizations.export',
        'packages.view',
        'packages.manage',
        'payments.view',
        'finance.view',
        'finance.export',
    ];

    $denied = [
        'organizations.manage',
        'organizations.delete',
        'agents.view',
        'agents.manage',
        'gateway.manage',
        'campaigns.view',
        'campaigns.manage',
        'admins.manage',
    ];

    foreach ($allowed as $permission) {
        expect($finance->can($permission))->toBeTrue();
    }

    foreach ($denied as $permission) {
        expect($finance->can($permission))->toBeFalse();
    }
});

test('support role cannot access finance, package edits, org delete, gateway, or admins', function () {
    $support = User::where('email', 'support@callforce.test')->firstOrFail();

    $allowed = [
        'dashboard.view',
        'organizations.view',
        'organizations.manage',
        'agents.view',
        'agents.manage',
        'packages.view',
        'campaigns.view',
        'campaigns.manage',
    ];

    $denied = [
        'organizations.delete',
        'organizations.export',
        'packages.manage',
        'payments.view',
        'gateway.manage',
        'finance.view',
        'finance.export',
        'admins.manage',
    ];

    foreach ($allowed as $permission) {
        expect($support->can($permission))->toBeTrue();
    }

    foreach ($denied as $permission) {
        expect($support->can($permission))->toBeFalse();
    }
});

test('all three seeded roles can access dashboard and receive shared roles and permissions', function (string $email, string $expectedRole) {
    $user = User::where('email', $email)->firstOrFail();

    $this->actingAs($user)
        ->get(route('dashboard'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->where('auth.roles', [$expectedRole])
            ->has('auth.permissions')
        );
})->with([
    ['superadmin@callforce.test', 'Super Admin'],
    ['finance@callforce.test', 'Finance'],
    ['support@callforce.test', 'Support'],
]);
