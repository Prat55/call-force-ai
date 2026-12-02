<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('agents', function (Blueprint $table) {
            $table->id();
            $table->foreignId('organization_id')->constrained()->cascadeOnDelete();
            $table->string('name');
            $table->string('phone_number', 32)->unique();
            $table->string('voice', 100);
            $table->json('languages');
            $table->string('direction', 20);
            $table->string('call_type', 20);
            $table->string('status', 20)->default('active');
            $table->boolean('transfer_enabled')->default(false);
            $table->string('transfer_number', 32)->nullable();
            $table->text('transfer_conditions')->nullable();
            $table->timestamps();
            $table->softDeletes();

            $table->index(['organization_id', 'status']);
            $table->index(['direction', 'call_type']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('agents');
    }
};
