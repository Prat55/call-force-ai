export type PaginationLink = {
    url: string | null;
    label: string;
    active: boolean;
};

export type PaginationMeta = {
    current_page: number;
    from: number | null;
    last_page: number;
    links?: PaginationLink[];
    path: string;
    per_page: number;
    to: number | null;
    total: number;
};

export type PaginatedResponse<T> = {
    data: T[];
    links: {
        first: string | null;
        last: string | null;
        prev: string | null;
        next: string | null;
    };
    meta: PaginationMeta;
};

export type Organization = {
    id: number;
    name: string;
    slug: string;
    email: string;
    status: 'active' | 'inactive';
    sms_enabled: boolean;
    call_transfer_enabled: boolean;
    caller_memory_enabled: boolean;
    concurrency_limit: number;
    wallet_balance_credits?: number;
    created_at: string | null;
    updated_at: string | null;
};

export type WalletTransaction = {
    id: number;
    type: 'purchase' | 'call_debit' | 'adjustment';
    credits: number;
    balance_after: number;
    reference_type: string;
    reference_id: number;
    created_at: string | null;
};

export type OrganizationOption = {
    id: number;
    name: string;
};

export type Agent = {
    id: number;
    organization_id: number;
    organization_name?: string;
    name: string;
    phone_number: string;
    voice: string;
    languages: string[];
    direction: 'inbound' | 'outbound';
    call_type: 'sip' | 'web';
    status: 'active' | 'inactive';
    transfer_enabled: boolean;
    transfer_number: string | null;
    transfer_conditions: string | null;
    created_at: string | null;
    updated_at: string | null;
};

export type PackageItem = {
    id: number;
    name: string;
    price_cents: number;
    credits: number;
    status: 'active' | 'inactive';
    payments_count?: number;
    created_at: string | null;
    updated_at: string | null;
};

export type Payment = {
    id: number;
    organization_id: number;
    organization_name?: string;
    package_id: number;
    package_name?: string;
    stripe_session_id: string;
    stripe_payment_intent_id: string | null;
    amount_cents: number;
    credits: number;
    status: 'pending' | 'paid' | 'failed';
    paid_at: string | null;
    created_at: string | null;
};

export type CallTransaction = {
    id: number;
    organization_id: number;
    organization_name?: string;
    agent_id: number;
    agent_name?: string;
    campaign_id: number | null;
    duration_seconds: number;
    cost_cents: number;
    revenue_cents: number;
    profit_cents: number;
    called_at: string;
};

export type OrgFinanceTotal = {
    organization_id: number;
    organization_name: string;
    calls_count: number;
    total_duration_seconds: number;
    revenue_cents: number;
    cost_cents: number;
    profit_cents: number;
    margin_percent: number;
};

export type CampaignStatus =
    | 'draft'
    | 'queued'
    | 'running'
    | 'paused'
    | 'stopped'
    | 'completed';

export type ContactStatus =
    | 'pending'
    | 'dialing'
    | 'in_progress'
    | 'ended'
    | 'declined'
    | 'unanswered'
    | 'failed'
    | 'cancelled';

export type Campaign = {
    id: number;
    organization_id: number;
    organization_name?: string;
    agent_id: number;
    agent_name?: string;
    from_number: string;
    name: string;
    status: CampaignStatus;
    total_contacts: number;
    started_at: string | null;
    finished_at: string | null;
    created_at: string | null;
};

export type CampaignContact = {
    id: number;
    phone_e164: string;
    name: string | null;
    context: string | null;
    custom_fields: Record<string, unknown> | null;
    status: ContactStatus;
    attempts: number;
    duration_seconds: number;
    last_attempt_at: string | null;
};
