<?php

declare(strict_types=1);

use App\Http\Controllers\AgentController;
use App\Http\Controllers\OrganizationController;
use Illuminate\Support\Facades\Route;

Route::inertia('/', 'welcome')->name('home');

Route::middleware(['auth', 'verified'])->group(function () {
    Route::inertia('dashboard', 'dashboard')
        ->middleware('can:dashboard.view')
        ->name('dashboard');

    Route::prefix('organizations')->name('organizations.')->group(function () {
        Route::get('/', [OrganizationController::class, 'index'])
            ->middleware('can:organizations.view')
            ->name('index');
        Route::get('/export', [OrganizationController::class, 'export'])
            ->middleware('can:organizations.export')
            ->name('export');
        Route::post('/', [OrganizationController::class, 'store'])
            ->middleware('can:organizations.manage')
            ->name('store');
        Route::post('/bulk', [OrganizationController::class, 'bulk'])
            ->middleware('can:organizations.manage')
            ->name('bulk');
        Route::get('/{organization}', [OrganizationController::class, 'show'])
            ->middleware('can:organizations.view')
            ->name('show');
        Route::put('/{organization}', [OrganizationController::class, 'update'])
            ->middleware('can:organizations.manage')
            ->name('update');
        Route::delete('/{organization}', [OrganizationController::class, 'destroy'])
            ->middleware('can:organizations.delete')
            ->name('destroy');
    });

    Route::prefix('agents')->name('agents.')->group(function () {
        Route::get('/', [AgentController::class, 'index'])
            ->middleware('can:agents.view')
            ->name('index');
        Route::post('/', [AgentController::class, 'store'])
            ->middleware('can:agents.manage')
            ->name('store');
        Route::put('/{agent}', [AgentController::class, 'update'])
            ->middleware('can:agents.manage')
            ->name('update');
        Route::delete('/{agent}', [AgentController::class, 'destroy'])
            ->middleware('can:agents.manage')
            ->name('destroy');
    });
});

require __DIR__.'/settings.php';
