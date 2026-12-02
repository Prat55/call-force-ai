<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Http\Requests\Package\StorePackageRequest;
use App\Http\Requests\Package\UpdatePackageRequest;
use App\Http\Resources\PackageResource;
use App\Http\Resources\PaymentResource;
use App\Models\Package;
use App\Services\PackageService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class PackageController extends Controller
{
    public function __construct(
        protected PackageService $packageService,
    ) {}

    public function index(Request $request): Response
    {
        $filters = $request->only(['search', 'status', 'sort', 'direction', 'tab']);
        $packages = $this->packageService->list($filters);

        $purchases = $request->user()?->can('payments.view')
            ? PaymentResource::collection($this->packageService->purchaseHistory())
            : null;

        return Inertia::render('packages/index', [
            'packages' => PackageResource::collection($packages),
            'purchases' => $purchases,
            'filters' => $filters,
        ]);
    }

    public function store(StorePackageRequest $request): RedirectResponse
    {
        $this->packageService->create($request->validated());

        return back()->with('success', 'Package created.');
    }

    public function update(UpdatePackageRequest $request, Package $package): RedirectResponse
    {
        $this->packageService->update($package, $request->validated());

        return back()->with('success', 'Package updated.');
    }

    public function destroy(Package $package): RedirectResponse
    {
        if ($package->payments()->exists()) {
            return back()->withErrors([
                'package' => 'Cannot delete a package that has existing payments. Mark it inactive instead.',
            ]);
        }

        $package->delete();

        return back()->with('success', 'Package deleted.');
    }
}
