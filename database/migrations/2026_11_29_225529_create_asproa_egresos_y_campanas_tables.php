<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('personal_limpieza', function (Blueprint $table) {
            $table->id();
            $table->string('ci', 30)->unique();
            $table->string('nombres');
            $table->string('apellidos');
            $table->string('telefono', 30)->nullable();
            $table->string('cargo')->default('Personal de Limpieza');
            $table->decimal('sueldo_mensual', 10, 2);
            $table->date('fecha_ingreso');
            $table->boolean('activo')->default(true);
            $table->timestamps();
        });

        Schema::create('pagos_personal', function (Blueprint $table) {
            $table->id();
            $table->foreignId('personal_limpieza_id')->constrained('personal_limpieza')->restrictOnDelete();
            $table->unsignedSmallInteger('anio');
            $table->unsignedTinyInteger('mes');
            $table->enum('tipo_pago', ['ANTICIPO', 'SALDO', 'PAGO_COMPLETO']);
            $table->date('fecha_pago');
            $table->string('concepto');
            $table->decimal('monto', 10, 2);
            $table->decimal('saldo_restante_mes', 10, 2)->default(0.00);
            $table->string('comprobante_firmado_path')->nullable();
            $table->foreignId('registrado_por_id')->constrained('users')->restrictOnDelete();
            $table->timestamps();
        });

        Schema::create('facturas_electricas', function (Blueprint $table) {
            $table->id();
            $table->unsignedSmallInteger('anio');
            $table->unsignedTinyInteger('mes');
            $table->string('nro_factura', 60);
            $table->string('codigo_consumidor', 60)->nullable();
            $table->decimal('consumo_kwh', 10, 2)->nullable();
            $table->decimal('monto_total', 10, 2);
            $table->date('fecha_emision');
            $table->date('fecha_vencimiento');
            $table->enum('estado', ['PENDIENTE', 'PAGADA'])->default('PENDIENTE');
            $table->date('fecha_pago')->nullable();
            $table->string('factura_archivo_path')->nullable();
            $table->string('comprobante_pago_path')->nullable();
            $table->foreignId('registrado_por_id')->constrained('users')->restrictOnDelete();
            $table->timestamps();
        });

        Schema::create('campanas_limpieza', function (Blueprint $table) {
            $table->id();
            $table->string('titulo');
            $table->date('fecha_jornada');
            $table->decimal('monto_aporte_por_socio', 10, 2);
            $table->text('descripcion')->nullable();
            $table->enum('estado', ['ABIERTA', 'CERRADA'])->default('ABIERTA');
            $table->foreignId('creado_por_id')->constrained('users')->restrictOnDelete();
            $table->timestamps();
        });

        Schema::create('aportes_limpieza', function (Blueprint $table) {
            $table->id();
            $table->foreignId('campana_limpieza_id')->constrained('campanas_limpieza')->cascadeOnDelete();
            $table->foreignId('socio_id')->constrained('socios')->restrictOnDelete();
            $table->decimal('monto', 10, 2);
            $table->enum('estado', ['PENDIENTE', 'PAGADO', 'EXONERADO'])->default('PENDIENTE');
            $table->enum('metodo_pago', ['EFECTIVO', 'QR'])->nullable();
            $table->string('comprobante_qr_path')->nullable();
            $table->timestamp('fecha_pago')->nullable();
            $table->foreignId('cobrado_por_id')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();

            $table->unique(['campana_limpieza_id', 'socio_id']);
        });

        Schema::create('gastos_limpieza', function (Blueprint $table) {
            $table->id();
            $table->foreignId('campana_limpieza_id')->constrained('campanas_limpieza')->cascadeOnDelete();
            $table->date('fecha_gasto');
            $table->enum('categoria', ['CISTERNA_AGUA', 'CREOLINA_DESINFECTANTE', 'DETERGENTE', 'PINTURA_BROCHAS', 'OTROS']);
            $table->string('descripcion');
            $table->string('proveedor')->nullable();
            $table->decimal('monto', 10, 2);
            $table->string('comprobante_path')->nullable();
            $table->foreignId('registrado_por_id')->constrained('users')->restrictOnDelete();
            $table->timestamps();
        });

        Schema::create('gastos_oficina', function (Blueprint $table) {
            $table->id();
            $table->date('fecha_gasto');
            $table->enum('categoria', ['MATERIAL_OFICINA', 'REFRIGERIOS', 'MANTENIMIENTO', 'OTROS']);
            $table->string('descripcion');
            $table->decimal('monto', 10, 2);
            $table->string('autorizado_por')->nullable();
            $table->string('comprobante_path')->nullable();
            $table->foreignId('registrado_por_id')->constrained('users')->restrictOnDelete();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('gastos_oficina');
        Schema::dropIfExists('gastos_limpieza');
        Schema::dropIfExists('aportes_limpieza');
        Schema::dropIfExists('campanas_limpieza');
        Schema::dropIfExists('facturas_electricas');
        Schema::dropIfExists('pagos_personal');
        Schema::dropIfExists('personal_limpieza');
    }
};