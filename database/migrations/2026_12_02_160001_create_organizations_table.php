<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('organizations', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('slug')->unique();
            $table->string('email');
            $table->string('status', 20)->default('active');
            $table->boolean('sms_enabled')->default(false);
            $table->boolean('call_transfer_enabled')->default(false);
            $table->boolean('caller_memory_enabled')->default(false);
            $table->unsignedInteger('concurrency_limit')->default(3);
            $table->timestamps();
            $table->softDeletes();

            $table->index(['status', 'created_at']);
            $table->index('created_at');
            $table->index('name');
            $table->index('deleted_at');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('organizations');
    }
};
