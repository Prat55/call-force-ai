<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('campaigns', function (Blueprint $table) {
            $table->id();
            $table->foreignId('organization_id')->constrained()->cascadeOnDelete();
            $table->foreignId('agent_id')->constrained()->cascadeOnDelete();
            $table->string('from_number', 32);
            $table->string('name');
            $table->string('status', 20)->default('draft');
            $table->unsignedInteger('total_contacts')->default(0);
            $table->timestamp('started_at')->nullable();
            $table->timestamp('finished_at')->nullable();
            $table->unsignedBigInteger('active_agent_key')
                ->nullable()
                ->virtualAs("CASE WHEN status IN ('queued', 'running', 'paused') THEN agent_id ELSE NULL END")
                ->unique();
            $table->timestamps();

            $table->index(['organization_id', 'status']);
            $table->index(['status', 'created_at']);
        });

        Schema::create('campaign_contacts', function (Blueprint $table) {
            $table->id();
            $table->foreignId('campaign_id')->constrained()->cascadeOnDelete();
            $table->string('phone_e164', 32);
            $table->string('name')->nullable();
            $table->text('context')->nullable();
            $table->json('custom_fields')->nullable();
            $table->string('status', 20)->default('pending');
            $table->unsignedInteger('attempts')->default(0);
            $table->unsignedInteger('duration_seconds')->default(0);
            $table->timestamp('last_attempt_at')->nullable();
            $table->timestamps();

            $table->unique(['campaign_id', 'phone_e164']);
            $table->index(['campaign_id', 'status']);
            $table->index('phone_e164');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('campaign_contacts');
        Schema::dropIfExists('campaigns');
    }
};
