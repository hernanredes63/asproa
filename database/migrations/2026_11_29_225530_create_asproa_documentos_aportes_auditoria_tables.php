<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('plantillas_documentos', function (Blueprint $table) {
            $table->id();
            $table->string('nombre');
            $table->enum('tipo', ['CERTIFICADO_SOCIO', 'ACTA_TRASPASO', 'CAMBIO_NOMBRE', 'OTRO']);
            $table->text('descripcion')->nullable();
            $table->string('archivo_docx_path');
            $table->boolean('requiere_solvencia')->default(true);
            $table->boolean('activo')->default(true);
            $table->foreignId('subido_por_id')->constrained('users')->restrictOnDelete();
            $table->timestamps();
        });

        Schema::create('documentos_emitidos', function (Blueprint $table) {
            $table->id();
            $table->string('correlativo', 30)->unique();
            $table->foreignId('plantilla_documento_id')->constrained('plantillas_documentos')->restrictOnDelete();
            $table->foreignId('socio_id')->constrained('socios')->restrictOnDelete();
            $table->foreignId('puesto_id')->nullable()->constrained('puestos')->nullOnDelete();
            $table->date('fecha_emision');
            $table->string('archivo_generado_path');
            $table->text('observaciones')->nullable();
            $table->foreignId('emitido_por_id')->constrained('users')->restrictOnDelete();
            $table->timestamps();
        });

        Schema::create('eventos_aportes', function (Blueprint $table) {
            $table->id();
            $table->string('titulo');
            $table->enum('tipo', ['ASAMBLEA', 'LIMPIEZA_ORDINARIA', 'APORTE_EXTRAORDINARIO']);
            $table->date('fecha_evento');
            $table->decimal('monto', 10, 2);
            $table->text('descripcion')->nullable();
            $table->timestamps();
        });

        Schema::create('aportes_socios', function (Blueprint $table) {
            $table->id();
            $table->foreignId('evento_aporte_id')->constrained('eventos_aportes')->cascadeOnDelete();
            $table->foreignId('socio_id')->constrained('socios')->restrictOnDelete();
            $table->enum('estado', ['ASISTIO', 'PENDIENTE', 'PAGADO'])->default('PENDIENTE');
            $table->decimal('monto', 10, 2);
            $table->timestamp('fecha_pago')->nullable();
            $table->foreignId('cobrado_por_id')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();

            $table->unique(['evento_aporte_id', 'socio_id']);
        });

        Schema::create('auditoria_logs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('usuario_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('accion', 80);
            $table->string('tabla_afectada', 80);
            $table->unsignedBigInteger('registro_id')->nullable();
            $table->text('motivo_obligatorio');
            $table->jsonb('datos_anteriores')->nullable();
            $table->jsonb('datos_nuevos')->nullable();
            $table->string('ip_address', 45)->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('auditoria_logs');
        Schema::dropIfExists('aportes_socios');
        Schema::dropIfExists('eventos_aportes');
        Schema::dropIfExists('documentos_emitidos');
        Schema::dropIfExists('plantillas_documentos');
    }
};