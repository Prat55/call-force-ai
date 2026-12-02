<?php

declare(strict_types=1);

use App\Http\Controllers\AgentController;
use App\Http\Controllers\CampaignController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\FinanceController;
use App\Http\Controllers\OrganizationController;
use App\Http\Controllers\PackageController;
use App\Http\Controllers\PaymentController;
use App\Http\Controllers\StripeWebhookController;
use Illuminate\Support\Facades\Route;

Route::inertia('/', 'welcome')->name('home');

Route::post('webhooks/stripe', StripeWebhookController::class)->name('webhooks.stripe');

Route::middleware(['auth', 'verified'])->group(function () {
    Route::get('dashboard', DashboardController::class)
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

    Route::prefix('packages')->name('packages.')->group(function () {
        Route::get('/', [PackageController::class, 'index'])
            ->middleware('can:packages.view')
            ->name('index');
        Route::post('/', [PackageController::class, 'store'])
            ->middleware('can:packages.manage')
            ->name('store');
        Route::put('/{package}', [PackageController::class, 'update'])
            ->middleware('can:packages.manage')
            ->name('update');
        Route::delete('/{package}', [PackageController::class, 'destroy'])
            ->middleware('can:packages.manage')
            ->name('destroy');
    });

    Route::prefix('payments')->name('payments.')->group(function () {
        Route::get('/', [PaymentController::class, 'index'])
            ->middleware('can:payments.view')
            ->name('index');
        Route::post('/checkout', [PaymentController::class, 'checkout'])
            ->middleware('can:gateway.manage')
            ->name('checkout');
        Route::get('/success', [PaymentController::class, 'success'])
            ->middleware('can:payments.view')
            ->name('success');
        Route::get('/cancel', [PaymentController::class, 'cancel'])
            ->middleware('can:payments.view')
            ->name('cancel');
        Route::put('/gateway', [PaymentController::class, 'updateGateway'])
            ->middleware('can:gateway.manage')
            ->name('gateway.update');
    });

    Route::prefix('finance')->name('finance.')->group(function () {
        Route::get('/', [FinanceController::class, 'index'])
            ->middleware('can:finance.view')
            ->name('index');
        Route::get('/export', [FinanceController::class, 'export'])
            ->middleware('can:finance.export')
            ->name('export');
    });

    Route::prefix('campaigns')->name('campaigns.')->group(function () {
        Route::get('/', [CampaignController::class, 'index'])
            ->middleware('can:campaigns.view')
            ->name('index');
        Route::post('/', [CampaignController::class, 'store'])
            ->middleware('can:campaigns.manage')
            ->name('store');
        Route::post('/preview', [CampaignController::class, 'preview'])
            ->middleware('can:campaigns.manage')
            ->name('preview');
        Route::get('/{campaign}', [CampaignController::class, 'show'])
            ->middleware('can:campaigns.view')
            ->name('show');
        Route::get('/{campaign}/status', [CampaignController::class, 'status'])
            ->middleware('can:campaigns.view')
            ->name('status');
        Route::get('/{campaign}/export', [CampaignController::class, 'export'])
            ->middleware('can:campaigns.view')
            ->name('export');
        Route::post('/{campaign}/start', [CampaignController::class, 'start'])
            ->middleware('can:campaigns.manage')
            ->name('start');
        Route::post('/{campaign}/pause', [CampaignController::class, 'pause'])
            ->middleware('can:campaigns.manage')
            ->name('pause');
        Route::post('/{campaign}/resume', [CampaignController::class, 'resume'])
            ->middleware('can:campaigns.manage')
            ->name('resume');
        Route::post('/{campaign}/stop', [CampaignController::class, 'stop'])
            ->middleware('can:campaigns.manage')
            ->name('stop');
    });
});

require __DIR__.'/settings.php';
