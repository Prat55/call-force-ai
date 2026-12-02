<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Http\Requests\Agent\StoreAgentRequest;
use App\Http\Requests\Agent\UpdateAgentRequest;
use App\Http\Resources\AgentResource;
use App\Models\Agent;
use App\Models\Organization;
use App\Services\AgentService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class AgentController extends Controller
{
    public function __construct(
        protected AgentService $agentService,
    ) {}

    public function index(Request $request): Response
    {
        $filters = $request->only([
            'search',
            'organization_id',
            'status',
            'direction',
            'call_type',
            'sort',
            'direction_order',
        ]);

        $agents = $this->agentService->list($filters);

        $organizations = Organization::query()
            ->orderBy('name')
            ->limit(200)
            ->get(['id', 'name']);

        return Inertia::render('agents/index', [
            'agents' => AgentResource::collection($agents),
            'organizations' => $organizations,
            'filters' => $filters,
        ]);
    }

    public function store(StoreAgentRequest $request): RedirectResponse
    {
        $this->agentService->create($request->validated());

        return back()->with('success', 'Agent created.');
    }

    public function update(UpdateAgentRequest $request, Agent $agent): RedirectResponse
    {
        $this->agentService->update($agent, $request->validated());

        return back()->with('success', 'Agent updated.');
    }

    public function destroy(Agent $agent): RedirectResponse
    {
        $agent->delete();

        return back()->with('success', 'Agent deleted.');
    }
}
