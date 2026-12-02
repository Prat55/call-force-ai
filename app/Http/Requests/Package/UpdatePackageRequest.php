<?php

declare(strict_types=1);

namespace App\Http\Requests\Package;

use App\Enums\PackageStatus;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdatePackageRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->can('packages.manage') ?? false;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:255'],
            'price_cents' => ['required', 'integer', 'min:100', 'max:100000000'],
            'credits' => ['required', 'integer', 'min:1', 'max:100000000'],
            'status' => ['required', Rule::enum(PackageStatus::class)],
        ];
    }
}
