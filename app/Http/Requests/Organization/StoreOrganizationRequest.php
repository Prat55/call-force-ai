<?php

declare(strict_types=1);

namespace App\Http\Requests\Organization;

use App\Enums\OrgStatus;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreOrganizationRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->can('organizations.manage') ?? false;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:255'],
            'slug' => ['nullable', 'string', 'max:255', 'alpha_dash', Rule::unique('organizations', 'slug')],
            'email' => ['required', 'email', 'max:255'],
            'status' => ['required', Rule::enum(OrgStatus::class)],
            'sms_enabled' => ['boolean'],
            'call_transfer_enabled' => ['boolean'],
            'caller_memory_enabled' => ['boolean'],
            'concurrency_limit' => ['required', 'integer', 'min:1', 'max:100'],
        ];
    }
}
