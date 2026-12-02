<?php

declare(strict_types=1);

namespace App\Http\Requests\Agent;

use App\Enums\AgentCallType;
use App\Enums\AgentDirection;
use App\Enums\AgentStatus;
use App\Models\Agent;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateAgentRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->can('agents.manage') ?? false;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        /** @var Agent $agent */
        $agent = $this->route('agent');

        return [
            'organization_id' => ['required', 'integer', Rule::exists('organizations', 'id')->whereNull('deleted_at')],
            'name' => ['required', 'string', 'max:255'],
            'phone_number' => ['required', 'string', 'regex:/^\+[1-9]\d{7,14}$/', Rule::unique('agents', 'phone_number')->ignore($agent->id)],
            'voice' => ['required', 'string', 'max:100'],
            'languages' => ['required', 'array', 'min:1'],
            'languages.*' => ['required', 'string', 'max:20'],
            'direction' => ['required', Rule::enum(AgentDirection::class)],
            'call_type' => ['required', Rule::enum(AgentCallType::class)],
            'status' => ['required', Rule::enum(AgentStatus::class)],
            'transfer_enabled' => ['boolean'],
            'transfer_number' => ['nullable', 'required_if:transfer_enabled,true', 'string', 'regex:/^\+[1-9]\d{7,14}$/'],
            'transfer_conditions' => ['nullable', 'string', 'max:2000'],
        ];
    }
}
