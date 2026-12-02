<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('call_transactions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('organization_id')->constrained()->cascadeOnDelete();
            $table->foreignId('agent_id')->constrained()->cascadeOnDelete();
            $table->unsignedBigInteger('campaign_id')->nullable();
            $table->unsignedInteger('duration_seconds');
            $table->bigInteger('cost_cents');
            $table->bigInteger('revenue_cents');
            $table->timestamp('called_at');
            $table->timestamps();

            $table->index(['organization_id', 'called_at']);
            $table->index(['agent_id', 'called_at']);
            $table->index('called_at');
            $table->index(['organization_id', 'called_at', 'revenue_cents', 'cost_cents'], 'call_tx_org_totals_idx');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('call_transactions');
    }
};
