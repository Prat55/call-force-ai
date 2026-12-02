<?php

declare(strict_types=1);

namespace App\Http\Requests\Campaign;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreCampaignRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->can('campaigns.manage') ?? false;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'organization_id' => ['required', 'integer', Rule::exists('organizations', 'id')->whereNull('deleted_at')],
            'agent_id' => ['required', 'integer', Rule::exists('agents', 'id')->whereNull('deleted_at')],
            'name' => ['required', 'string', 'max:255'],
            'from_number' => ['nullable', 'string', 'regex:/^\+[1-9]\d{7,14}$/'],
            'contacts_file' => ['required', 'file', 'mimes:csv,txt,xlsx,xls', 'max:10240'],
            'start_immediately' => ['boolean'],
        ];
    }
}
