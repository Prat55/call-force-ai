<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('stripe_events', function (Blueprint $table) {
            $table->id();
            $table->string('stripe_event_id')->unique();
            $table->string('type', 100);
            $table->timestamp('processed_at');
            $table->timestamps();
        });

        Schema::create('gateway_settings', function (Blueprint $table) {
            $table->id();
            $table->string('provider', 50)->unique()->default('stripe');
            $table->text('secret_key')->nullable();
            $table->text('webhook_secret')->nullable();
            $table->string('mode', 20)->default('test');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('gateway_settings');
        Schema::dropIfExists('stripe_events');
    }
};
