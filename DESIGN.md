# DESIGN.md – Call Force AI Super-Admin Panel

## 1. Goal and scope

A staff-only panel to run an AI calling platform: manage organizations and agents, sell credit packages, track per-call cost vs revenue, and run outbound calling campaigns.

**In scope (must have):** roles, dashboard, organizations, agents, packages, Stripe payments, finance, campaigns, seeders, feature tests.
**Bonus (if time):** audit log, admin 2FA, queued monthly finance email.
**Out of scope:** real telephony, real AI voice, React Native app, customer-facing portal. The dialer is fake.

## 2. Architecture

```
Browser (React + TS, Inertia)
        │
Laravel 11 or Latest (routes → middleware → controllers → services → Eloquent)
        │                           │
     MySQL                    Database queue → Jobs (DialCampaignJob, ExportJobs)
        │
   Stripe Checkout  ──webhook──▶  /webhooks/stripe  (no auth, signature verified)
```

- **Inertia** keeps one repo and one deploy. Controllers are the API, so authorization lives in middleware and policies.
- **Service classes** hold business logic: `WalletService`, `StripeCheckoutService`, `StripeWebhookHandler`, `FinanceReportService`, `CampaignService`, `FakeDialer`.
- **Queue** uses the `database` driver so no Redis is required.

## 3. Roles and permissions

Roles are seeded with `spatie/laravel-permission`. Permissions are enforced with route middleware (`can:`) and policies.

| Permission | Super Admin | Finance | Support |
|---|:--:|:--:|:--:|
| dashboard.view | ✅ | ✅ | ✅ |
| organizations.view | ✅ | ✅ | ✅ |
| organizations.manage (create/edit/status/delete/bulk) | ✅ | ❌ | ✅ (create/edit/status only, no delete) |
| organizations.export | ✅ | ✅ | ❌ |
| agents.view | ✅ | ❌ | ✅ |
| agents.manage | ✅ | ❌ | ✅ |
| packages.view | ✅ | ✅ | ✅ |
| packages.manage | ✅ | ✅ | ❌ |
| payments.view / gateway.manage | ✅ | ✅ (view only) | ❌ |
| finance.view / finance.export | ✅ | ✅ | ❌ |
| campaigns.view | ✅ | ❌ | ✅ |
| campaigns.manage | ✅ | ❌ | ✅ |
| admins.manage | ✅ | ❌ | ❌ |

The matrix is an assumption; document any change in the README Decisions section.

## 4. Data model

All money columns are integer minor units (`*_cents`). All tables have `created_at`/`updated_at`.

**users** – staff (id, name, email, password, two-factor columns from starter kit). Role via spatie tables.

**organizations** – id, name, slug, email, status (`active|inactive`), `sms_enabled`, `call_transfer_enabled`, `caller_memory_enabled`, `concurrency_limit` (default 3), `deleted_at`.
Indexes: `(status, created_at)`, `created_at`, `name`, `deleted_at`.

**wallets** – organization_id (unique), balance_credits (bigint).

**wallet_transactions** – id, wallet_id, type (`purchase|call_debit|adjustment`), credits (signed), balance_after, reference_type, reference_id.
Unique: `(reference_type, reference_id)` so one source event can only create one entry.

**agents** – id, organization_id, name, phone_number, voice, languages (JSON), direction (`inbound|outbound`), call_type (`sip|web`), status, transfer_enabled, transfer_number, transfer_conditions (text).
Indexes: `(organization_id, status)`, `(direction, call_type)`, unique `phone_number`.

**packages** – id, name, price_cents, credits, status (`active|inactive`).

**payments** – id, organization_id, package_id, stripe_session_id (unique), stripe_payment_intent_id, amount_cents, credits, status (`pending|paid|failed`), paid_at.
Indexes: `(organization_id, created_at)`, `status`.

**stripe_events** – id, stripe_event_id (**unique**), type, processed_at.

**gateway_settings** – id, provider, `secret_key` (encrypted cast), `webhook_secret` (encrypted cast), mode. Accessor returns a masked value for display.

**call_transactions** – id, organization_id, agent_id, campaign_id (nullable), duration_seconds, cost_cents, revenue_cents, `called_at`.
Profit is derived (`revenue_cents - cost_cents`), not stored, or stored as a generated column if filtering by it is needed.
Indexes: `(organization_id, called_at)`, `(agent_id, called_at)`, `called_at`, `(organization_id, called_at, revenue_cents, cost_cents)` for the org totals query.

**campaigns** – id, organization_id, agent_id, from_number, name, status (`draft|queued|running|paused|stopped|completed`), total_contacts, started_at, finished_at, **`active_agent_key`** (generated column: `agent_id` when status in running/queued/paused, else NULL) with a **unique index**, which enforces one active campaign per agent in the database.
Indexes: `(organization_id, status)`, `(status, created_at)`.

**campaign_contacts** – id, campaign_id, phone_e164, name, context, custom_fields (JSON), status (`pending|dialing|in_progress|ended|declined|unanswered|failed|cancelled`), attempts, duration_seconds, last_attempt_at.
Indexes: unique `(campaign_id, phone_e164)`, `(campaign_id, status)`, `phone_e164`.

**audit_logs** (bonus) – id, user_id, action, subject_type, subject_id, changes (JSON), ip.

## 5. Key flows

### 5.1 Payments and idempotent webhook

1. Staff (or the org flow) picks a package, the server creates a `payments` row (`pending`) and a Stripe Checkout Session; `stripe_session_id` is stored and the user is redirected.
2. Stripe calls `POST /webhooks/stripe`.
3. Handler:
   1. Verify signature with the decrypted webhook secret. Invalid gives 400.
   2. `DB::transaction`:
      - `INSERT` into `stripe_events` with the event id. If a unique violation occurs, return 200 (already processed) and stop.
      - Find the payment by `stripe_session_id` with `lockForUpdate()`.
      - If already `paid`, stop.
      - Mark `paid`, create the wallet transaction (`reference = payment id`, protected by the unique index), and increase the wallet balance.
   3. Return 200.

Idempotency has three layers: unique event id, payment status check under lock, and unique wallet reference. Any one of them stops a double credit. The test posts the same payload twice and asserts one credit.

### 5.2 Wallet balance

Balance is a cached total updated inside the same transaction as the ledger row. `balance_after` on each row lets us audit it. Call debits use the same `WalletService`.

### 5.3 Finance

- **Per-call ledger:** query `call_transactions` joined to organization and agent names, filters (org, agent, date range, profit/loss), cursor or paginated, ordered by `called_at desc`. CSV export streams with `chunkById`.
- **Org totals:** one aggregate query:
  `SELECT organization_id, SUM(revenue_cents) revenue, SUM(cost_cents) cost, SUM(revenue_cents-cost_cents) profit FROM call_transactions WHERE called_at BETWEEN ? AND ? GROUP BY organization_id`
  Margin % = `profit / revenue * 100`, with a guard for zero revenue. Profit-only and loss-only use `HAVING profit > 0` or `< 0`.
- **Dashboard:** monthly series via `GROUP BY DATE_FORMAT(called_at,'%Y-%m')`, with stat cards from a few cheap aggregates (cache for 60 seconds if needed).

### 5.4 Campaigns

**Creation.** Upload CSV or XLSX, then `CampaignImportService`:
- Parses rows, requires `phone` (E.164, regex `^\+[1-9]\d{7,14}$`), keeps `name`, `context`, and puts any other columns in `custom_fields`.
- Rejects invalid rows, de-duplicates numbers inside the file, and enforces a size cap (e.g. 5,000 contacts, configurable).
- Blocks numbers that already exist in another **active** campaign of the same organization.
- Shows a summary: accepted, invalid (with row numbers), duplicates, blocked.

**Start rules.** In a transaction with `lockForUpdate()` on the organization row: check the agent has no active campaign (the unique `active_agent_key` is the final guard) and that no number clashes with another active campaign.

**State machine.**
```
draft → queued → running ⇄ paused
                  │          │
                  └──► stopped (cancels pending contacts)
running → completed (no pending/dialing left)
```

**Dialer job (`DialCampaignJob`).**
1. Reload the campaign. If not `running`, exit (this is how pause and stop take effect).
2. Compute free slots = `organization.concurrency_limit − count(dialing + in_progress across the org's campaigns)`.
3. Atomically claim up to N contacts: `UPDATE ... SET status='dialing', attempts=attempts+1 WHERE id IN (...) AND status='pending'`, inside a transaction using `lockForUpdate` / `skip locked`. This prevents two workers claiming the same contact.
4. For each claimed contact, `FakeDialer` randomly returns `answered` (then `in_progress`, a random duration, then `ended`), `declined`, `unanswered`, or `failed`. Answered calls create a `call_transaction`.
5. Re-dispatch itself with a short delay while pending contacts remain. Mark `completed` when none are left.

**Pause** sets status `paused`, and the job stops claiming (in-flight calls finish). **Resume** sets `running` and dispatches the job. **Stop** sets `stopped` and marks all `pending` contacts `cancelled`.

**Live progress.** The campaign page polls a small JSON endpoint every 2–3 seconds that returns `status` counts via a single `GROUP BY status` query. (Polling is simpler to explain than websockets.)

**Report.** CSV/XLSX export of contacts with status, attempts, duration.

## 6. Pages and UI

Layout: sidebar (Dashboard, Organizations, Agents, Packages, Payments, Finance, Campaigns, Settings), top bar with user and role badge. Menu items are hidden by permission.

| Page | Contents |
|---|---|
| Login | Email/password, 2FA challenge |
| Dashboard | Cards: active/inactive orgs, active agents, calls this month, revenue, cost, profit. Line/bar chart: monthly revenue vs cost |
| Organizations | Table with search, status, date range, feature toggles (SMS, call transfer, caller memory), pagination, row checkbox + bulk (activate, deactivate, delete), CSV export, create/edit drawer |
| Organization detail | Profile, feature flags, agents list, wallet balance, transactions (paginated) |
| Agents | Table filtered by organization, status, inbound/outbound, SIP/web. Create/edit form: name, org, phone, voice, languages, transfer settings |
| Packages | CRUD, purchase history tab |
| Payments | Buy-package button → Stripe Checkout → success/cancel page. Gateway settings with masked keys |
| Finance | Tab 1: per-call ledger. Tab 2: organization totals with margin %, All / Profit-only / Loss-only toggle. Export on both |
| Campaigns | History table with filters. Create wizard (agent, number, upload, validation summary). Detail page with live counts, progress bar, Pause / Resume / Stop, contacts table, report download |

Design principles: dense but readable tables, consistent filter bar, loss shown in red and profit in green (with text/sign as well as color), clear empty and error states, and keyboard-accessible controls.

## 7. Performance plan

- Server-side pagination everywhere; default 25 rows.
- Eager loading plus `Model::preventLazyLoading(! app()->isProduction())`.
- Indexes listed in §4. Check key queries with `EXPLAIN`.
- Aggregates in SQL, not PHP loops.
- Seeder uses chunked bulk `insert()` (not factories per row) for the 20,000 transactions.
- Exports stream in chunks.

## 8. Seeder plan

`php artisan migrate --seed` creates:
- 3 staff users (one per role) plus roles and permissions.
- 6 packages.
- 50+ organizations (mix of active/inactive, random feature flags), each with a wallet.
- 200+ agents spread across organizations (mixed direction and call type).
- 20,000+ call transactions across the last 12 months, with some organizations deliberately loss-making (cost > revenue).
- A set of purchase payments and wallet ledger rows.
- 3–4 campaigns in different states (completed, running, paused, stopped) with contacts.
- Fake gateway settings with placeholder test keys only.

## 9. Testing plan

Pest feature tests covering: role permissions (403s), webhook idempotency, finance totals and margin, campaign pause/resume/stop. Add a test for the one-active-campaign-per-agent rule and CSV validation if time allows.

## 10. Decisions and trade-offs (copy into README)

- **Inertia over separate API:** faster delivery, one repo; authorization still enforced in middleware and policies.
- **Integer money:** avoids float rounding errors.
- **Polling over websockets:** simpler, enough for a demo.
- **Database queue:** no Redis dependency, easy setup.
- **Fake dialer:** randomized outcomes with a seeded option for deterministic tests.
- **Skipped (if not done):** React Native, real telephony, email delivery beyond log driver, advanced audit UI.
