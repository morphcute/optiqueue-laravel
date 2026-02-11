<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            if (! Schema::hasColumn('users', 'phone')) {
                $table->string('phone', 50)->nullable()->after('email');
            }
            if (! Schema::hasColumn('users', 'country')) {
                $table->string('country', 100)->nullable()->after('phone');
            }
            if (! Schema::hasColumn('users', 'city_state')) {
                $table->string('city_state', 150)->nullable()->after('country');
            }
            if (! Schema::hasColumn('users', 'postal_code')) {
                $table->string('postal_code', 30)->nullable()->after('city_state');
            }
            if (! Schema::hasColumn('users', 'tax_id')) {
                $table->string('tax_id', 80)->nullable()->after('postal_code');
            }
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $cols = array_filter(['phone', 'country', 'city_state', 'postal_code', 'tax_id'], function ($c) {
                return Schema::hasColumn('users', $c);
            });
            if (count($cols) > 0) {
                $table->dropColumn($cols);
            }
        });
    }
};

