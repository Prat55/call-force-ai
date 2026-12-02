# Call Force AI – Super-Admin Panel

Internal staff panel for an AI voice-calling platform. Staff manage organizations, AI voice agents, credit packages, Stripe test-mode payments, call finance ledgers, and outbound calling campaigns.

## Stack

- **Backend:** Laravel 13 on PHP 8.5, MySQL 8 (`utf8mb4`), Pest, Larastan (PHPStan), Laravel Pint
- **Frontend:** React 19 + TypeScript (strict) via Inertia v3, Tailwind CSS v4, shadcn/ui, Recharts
- **Auth & Roles:** Laravel Fortify (with 2FA & Passkeys) + `spatie/laravel-permission`
- **Payments:** Stripe Checkout (test mode) via `stripe/stripe-php`
- **Import / Export:** `maatwebsite/excel` + chunked CSV streaming
- **Queue:** `database` driver (no Redis required)

## Setup

```bash
composer install && npm install
cp .env.example .env && php artisan key:generate
# Configure MySQL credentials in .env (DB_DATABASE=call_force_ai)
php artisan migrate --seed
npm run build
php artisan serve
php artisan queue:work   # required for background campaign dialing
```

Stripe webhook forwarding locally:

```bash
stripe listen --forward-to localhost:8000/webhooks/stripe
```

## Test Accounts

| Role | Email | Password |
|---|---|---|
| Super Admin | `superadmin@callforce.test` | `password` |
| Finance | `finance@callforce.test` | `password` |
| Support | `support@callforce.test` | `password` |

## Testing & Quality Checks

```bash
composer test          # Pint --test, PHPStan, and full Pest suite
npm run types:check    # TypeScript strict check (tsc --noEmit)
npm run build          # Production Vite build
```

## Decisions & Trade-offs

- **Why Inertia instead of a separate API:** Keeps one repository, one deployment, and shared TypeScript route helpers (Wayfinder) while still enforcing every permission server-side via `can:` middleware and Policies.
- **Why integer money:** All monetary values (`price_cents`, `amount_cents`, `cost_cents`, `revenue_cents`) are stored as integer minor units (`*_cents`) to avoid floating-point rounding errors. Profit is derived as `revenue_cents - cost_cents` and may be negative.
- **How idempotency works:** Stripe webhook processing (`StripeWebhookHandler`) verifies the `Stripe-Signature` header and enforces three layers inside `DB::transaction()`: (1) unique `stripe_events.stripe_event_id` insert, (2) `Payment` row lock (`lockForUpdate()`) with `status === Paid` guard, and (3) `WalletService::credit()` writing a `wallet_transactions` row protected by a unique `(reference_type, reference_id)` index.
- **How campaign concurrency is enforced:** One active campaign per agent is enforced in `CampaignService::start()` under an organization row lock (`lockForUpdate()`) and backed at the database layer by a unique index on the generated `active_agent_key` column (`CASE WHEN status IN ('queued', 'running', 'paused') THEN agent_id ELSE NULL END`). Per-organization call concurrency is enforced atomically in `DialCampaignJob` by locking the `Organization` row, counting in-flight (`dialing` / `in_progress`) contacts across the org, and claiming up to `freeSlots` pending contacts.
- **Polling over WebSockets:** Campaign detail pages poll `GET /campaigns/{campaign}/status` every 2.5 seconds for live status counts, which avoids WebSocket infrastructure while keeping the UI responsive.
- **Database queue & FakeDialer:** Uses Laravel's `database` queue driver (no Redis dependency) and `FakeDialer` for simulated call outcomes (`answered`, `declined`, `unanswered`, `failed`).
- **What was skipped and why:** Real telephony/SIP integration, real AI voice synthesis, React Native client app, and customer-facing portal were out of scope per `DESIGN.md`. Bonus items (audit log UI, queued monthly finance email) were deferred to keep the core feature set clean and thoroughly tested.
