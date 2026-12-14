<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('actas_asambleas', function (Blueprint $table) {
            $table->id();
            $table->string('numero_acta', 50)->unique();
            $table->string('titulo');
            $table->enum('tipo', ['ORDINARIA', 'EXTRAORDINARIA'])->default('ORDINARIA');
            $table->date('fecha_asamblea');
            $table->text('orden_del_dia')->nullable();
            $table->text('resumen_acuerdos');
            $table->string('archivo_copia_path');
            $table->foreignId('subido_por_id')->constrained('users')->restrictOnDelete();
            $table->timestamps();
        });

        Schema::create('entregas_copias_actas', function (Blueprint $table) {
            $table->id();
            $table->foreignId('acta_asamblea_id')->constrained('actas_asambleas')->cascadeOnDelete();
            $table->string('nombre_directivo');
            $table->string('cargo_directivo')->nullable();
            $table->date('fecha_entrega');
            $table->string('motivo')->nullable();
            $table->foreignId('entregado_por_id')->constrained('users')->restrictOnDelete();
            $table->timestamps();
        });

        Schema::create('acuerdos_tarifarios', function (Blueprint $table) {
            $table->id();
            $table->foreignId('acta_asamblea_id')->nullable()->constrained('actas_asambleas')->nullOnDelete();
            $table->date('fecha_reunion');
            $table->enum('servicio_afectado', ['LUZ', 'SITIAJE'])->default('LUZ');
            $table->enum('criterio_ajuste', ['MONTO_FIJO_PUESTO', 'PORCENTAJE', 'POR_KWH_INVENTARIO']);
            $table->decimal('valor_referencia', 10, 2)->nullable();
            $table->text('descripcion_acuerdo');
            $table->unsignedSmallInteger('anio_vigencia');
            $table->unsignedTinyInteger('mes_vigencia');
            $table->boolean('aplicado')->default(false);
            $table->foreignId('usuario_id')->constrained('users')->restrictOnDelete();
            $table->timestamps();
        });

        Schema::create('puesto_inventario_electrico', function (Blueprint $table) {
            $table->id();
            $table->foreignId('puesto_id')->constrained('puestos')->cascadeOnDelete();
            $table->enum('tipo_equipo', ['FOCO', 'TOMA', 'REFRIGERADOR', 'CONGELADOR', 'OTRO']);
            $table->string('descripcion')->nullable();
            $table->unsignedSmallInteger('cantidad')->default(1);
            $table->decimal('tarifa_unitaria', 10, 2)->default(0.00);
            $table->boolean('activo')->default(true);
            $table->timestamps();
        });

        Schema::create('periodos_cobro', function (Blueprint $table) {
            $table->id();
            $table->unsignedSmallInteger('anio');
            $table->unsignedTinyInteger('mes');
            $table->date('fecha_generacion');
            $table->enum('estado', ['ABIERTO', 'CERRADO'])->default('ABIERTO');
            $table->timestamps();

            $table->unique(['anio', 'mes']);
        });

        Schema::create('arqueos_diarios', function (Blueprint $table) {
            $table->id();
            $table->date('fecha_arqueo');
            $table->foreignId('usuario_id')->constrained('users')->restrictOnDelete();
            $table->string('sectores_cobrados')->nullable();
            $table->unsignedInteger('cantidad_recibos')->default(0);
            $table->decimal('total_sitiaje_efectivo', 10, 2)->default(0.00);
            $table->decimal('total_sitiaje_qr', 10, 2)->default(0.00);
            $table->decimal('total_luz_efectivo', 10, 2)->default(0.00);
            $table->decimal('total_luz_qr', 10, 2)->default(0.00);
            $table->decimal('total_recaudado', 10, 2)->default(0.00);
            $table->text('observaciones')->nullable();
            $table->timestamps();
        });

        Schema::create('recibos', function (Blueprint $table) {
            $table->id();
            $table->string('nro_recibo', 20)->unique();
            $table->string('codigo_verificacion', 30)->unique();
            $table->foreignId('puesto_id')->constrained('puestos')->restrictOnDelete();
            $table->foreignId('periodo_id')->constrained('periodos_cobro')->restrictOnDelete();
            $table->enum('servicio', ['SITIAJE', 'LUZ']);
            $table->foreignId('arqueo_id')->nullable()->constrained('arqueos_diarios')->nullOnDelete();

            // Instantánea congelada al emitir el recibo
            $table->unsignedBigInteger('snapshot_socio_id');
            $table->string('snapshot_socio_nombre');
            $table->string('snapshot_socio_ci', 30);
            $table->string('snapshot_puesto_numero', 30);
            $table->string('snapshot_sector_nombre');

            $table->string('concepto_glosa');
            $table->decimal('monto', 10, 2);
            $table->string('monto_literal');
            $table->enum('estado', ['PENDIENTE', 'PAGADO', 'ANULADO'])->default('PENDIENTE');

            $table->boolean('impreso')->default(false);
            $table->timestamp('fecha_impresion')->nullable();

            $table->enum('metodo_pago', ['EFECTIVO', 'QR'])->nullable();
            $table->string('nro_comprobante_qr', 80)->nullable();
            $table->string('comprobante_qr_path')->nullable();
            $table->timestamp('fecha_pago')->nullable();
            $table->foreignId('cobrado_por_id')->nullable()->constrained('users')->nullOnDelete();

            // Migración de recibos físicos antiguos
            $table->boolean('es_migrado')->default(false);
            $table->string('nro_recibo_fisico_antiguo', 30)->nullable();
            $table->string('foto_respaldo_antiguo_path')->nullable();

            // Control de anulaciones
            $table->text('motivo_anulacion')->nullable();
            $table->foreignId('anulado_por_id')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('fecha_anulacion')->nullable();
            $table->timestamps();
        });

        // Impide duplicar un recibo activo para el mismo puesto, periodo y servicio, pero permite reemitir si el anterior fue ANULADO
        DB::statement("CREATE UNIQUE INDEX recibos_puesto_periodo_servicio_activo_unique ON recibos (puesto_id, periodo_id, servicio) WHERE estado <> 'ANULADO'");
    }

    public function down(): void
    {
        Schema::dropIfExists('recibos');
        Schema::dropIfExists('arqueos_diarios');
        Schema::dropIfExists('periodos_cobro');
        Schema::dropIfExists('puesto_inventario_electrico');
        Schema::dropIfExists('acuerdos_tarifarios');
        Schema::dropIfExists('entregas_copias_actas');
        Schema::dropIfExists('actas_asambleas');
    }
};