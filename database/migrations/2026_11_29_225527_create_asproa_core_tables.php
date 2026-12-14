<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('configuracion_sistema', function (Blueprint $table) {
            $table->id();
            $table->string('nombre_asociacion')->default('ASOCIACIÓN DE PEQUEÑOS PRODUCTORES AGROPECUARIOS "A.S.P.R.O.A."');
            $table->string('personeria_juridica')->default('R.S. No. 216496');
            $table->string('ciudad')->default('Santa Cruz - Bolivia');
            $table->decimal('monto_sitiaje_mensual', 10, 2)->default(30.00);
            $table->enum('modo_calculo_luz', ['TARIFA_FIJA', 'INVENTARIO_CARGA'])->default('TARIFA_FIJA');
            $table->boolean('inventario_electrico_activo')->default(false);
            $table->unsignedTinyInteger('dia_generacion')->default(28);
            $table->unsignedSmallInteger('max_dias_puesto_cerrado')->default(15);
            $table->timestamps();
        });

        Schema::create('sectores', function (Blueprint $table) {
            $table->id();
            $table->string('nombre')->unique();
            $table->string('descripcion')->nullable();
            $table->unsignedInteger('orden_recorrido')->default(1);
            $table->boolean('activo')->default(true);
            $table->timestamps();
        });

        Schema::create('socios', function (Blueprint $table) {
            $table->id();
            $table->string('ci', 30)->unique();
            $table->string('ci_expedido', 10)->nullable();
            $table->string('nombres');
            $table->string('apellidos');
            $table->string('telefono', 30)->nullable();
            $table->string('direccion')->nullable();
            $table->date('fecha_ingreso')->nullable();
            $table->enum('estado', ['ACTIVO', 'DESCONOCIDO', 'INACTIVO'])->default('ACTIVO');
            // Respaldo de Cédula de Identidad y datos listos para el futuro módulo de credenciales
            $table->string('ci_anverso_path')->nullable();
            $table->string('ci_reverso_path')->nullable();
            $table->string('foto_credencial_path')->nullable();
            $table->string('codigo_credencial', 50)->unique()->nullable();
            $table->text('observaciones')->nullable();
            $table->timestamps();
            $table->softDeletes();
        });

        Schema::create('puestos', function (Blueprint $table) {
            $table->id();
            $table->string('numero_puesto', 30);
            $table->foreignId('sector_id')->constrained('sectores')->restrictOnDelete();
            $table->foreignId('socio_id')->constrained('socios')->restrictOnDelete();
            $table->enum('estado', ['ACTIVO', 'CERRADO_TEMPORAL', 'SUSPENDIDO'])->default('ACTIVO');
            $table->date('fecha_cierre_temporal')->nullable();
            $table->decimal('tarifa_luz_fija', 10, 2)->default(0.00);
            $table->boolean('servicio_sitiaje_activo')->default(true);
            $table->boolean('servicio_luz_activo')->default(true);
            $table->text('observaciones')->nullable();
            $table->timestamps();

            $table->unique(['sector_id', 'numero_puesto']);
        });

        Schema::create('traspasos_historial', function (Blueprint $table) {
            $table->id();
            $table->foreignId('puesto_id')->constrained('puestos')->restrictOnDelete();
            $table->foreignId('socio_anterior_id')->constrained('socios')->restrictOnDelete();
            $table->foreignId('socio_nuevo_id')->constrained('socios')->restrictOnDelete();
            $table->enum('tipo_traspaso', ['REGULAR_ADMINISTRACION', 'REGULARIZACION_POSTERIOR'])->default('REGULAR_ADMINISTRACION');
            $table->date('fecha_traspaso');
            $table->string('documento_respaldo_path')->nullable();
            $table->text('observaciones')->nullable();
            $table->foreignId('usuario_id')->constrained('users')->restrictOnDelete();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('traspasos_historial');
        Schema::dropIfExists('puestos');
        Schema::dropIfExists('socios');
        Schema::dropIfExists('sectores');
        Schema::dropIfExists('configuracion_sistema');
    }
};