<?php

declare(strict_types=1);

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\Models\Role;
use Spatie\Permission\PermissionRegistrar;

class RolesAndPermissionsSeeder extends Seeder
{
    /**
     * All platform permissions defined in DESIGN.md §3.
     *
     * @var list<string>
     */
    public const array PERMISSIONS = [
        'dashboard.view',
        'organizations.view',
        'organizations.manage',
        'organizations.delete',
        'organizations.export',
        'agents.view',
        'agents.manage',
        'packages.view',
        'packages.manage',
        'payments.view',
        'gateway.manage',
        'finance.view',
        'finance.export',
        'campaigns.view',
        'campaigns.manage',
        'admins.manage',
    ];

    public function run(): void
    {
        app()->make(PermissionRegistrar::class)->forgetCachedPermissions();

        foreach (self::PERMISSIONS as $permission) {
            Permission::findOrCreate($permission, 'web');
        }

        app()->make(PermissionRegistrar::class)->forgetCachedPermissions();

        $superAdmin = Role::findOrCreate('Super Admin', 'web');
        $superAdmin->syncPermissions(self::PERMISSIONS);

        $finance = Role::findOrCreate('Finance', 'web');
        $finance->syncPermissions([
            'dashboard.view',
            'organizations.view',
            'organizations.export',
            'packages.view',
            'packages.manage',
            'payments.view',
            'finance.view',
            'finance.export',
        ]);

        $support = Role::findOrCreate('Support', 'web');
        $support->syncPermissions([
            'dashboard.view',
            'organizations.view',
            'organizations.manage',
            'agents.view',
            'agents.manage',
            'packages.view',
            'campaigns.view',
            'campaigns.manage',
        ]);
    }
}
