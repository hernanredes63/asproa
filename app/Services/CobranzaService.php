<?php

namespace App\Services;

use App\Models\ArqueoDiario;
use App\Models\AuditoriaLog;
use App\Models\ConfiguracionSistema;
use App\Models\PeriodoCobro;
use App\Models\Puesto;
use App\Models\Recibo;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use NumberFormatter;

class CobranzaService
{
    private const MESES = [
        1 => 'Enero', 2 => 'Febrero', 3 => 'Marzo', 4 => 'Abril',
        5 => 'Mayo', 6 => 'Junio', 7 => 'Julio', 8 => 'Agosto',
        9 => 'Septiembre', 10 => 'Octubre', 11 => 'Noviembre', 12 => 'Diciembre',
    ];

    public function nombreMes(int $mes): string
    {
        return self::MESES[$mes] ?? '';
    }

    public function montoALiteral(float $monto): string
    {
        $entero = (int) floor($monto);
        $centavos = (int) round(($monto - $entero) * 100);

        $formatter = new NumberFormatter('es', NumberFormatter::SPELLOUT);
        $texto = ucfirst($formatter->format($entero));
        $fraccion = str_pad((string) $centavos, 2, '0', STR_PAD_LEFT);

        return "{$texto} {$fraccion}/100 Bolivianos";
    }

    public function generarLotePeriodo(int $anio, int $mes, ?int $puestoId = null): array
    {
        return DB::transaction(function () use ($anio, $mes, $puestoId) {
            $config = ConfiguracionSistema::firstOrFail();

            $periodo = PeriodoCobro::firstOrCreate(
                ['anio' => $anio, 'mes' => $mes],
                ['fecha_generacion' => now()->toDateString(), 'estado' => 'ABIERTO']
            );

            $puestos = Puesto::with(['socio', 'sector'])
                ->whereIn('estado', ['ACTIVO', 'CERRADO_TEMPORAL'])
                ->when($puestoId, fn ($q) => $q->where('id', $puestoId))
                ->get();

            $creados = 0;
            $mesTexto = $this->nombreMes($mes);

            foreach ($puestos as $puesto) {
                if (!$puesto->socio || $puesto->socio->estado === 'DESCONOCIDO') {
                    continue;
                }

                if ($puesto->servicio_sitiaje_activo && (float) $config->monto_sitiaje_mensual > 0) {
                    $creados += $this->crearReciboSiNoExiste(
                        $puesto,
                        $periodo,
                        'SITIAJE',
                        (float) $config->monto_sitiaje_mensual,
                        "Servicios Prestados de {$mesTexto} {$anio}"
                    );
                }

                if ($puesto->servicio_luz_activo && (float) $puesto->tarifa_luz_fija > 0) {
                    $creados += $this->crearReciboSiNoExiste(
                        $puesto,
                        $periodo,
                        'LUZ',
                        (float) $puesto->tarifa_luz_fija,
                        "Luz de {$mesTexto} {$anio}"
                    );
                }
            }

            return ['periodo' => $periodo, 'creados' => $creados];
        });
    }

    private function crearReciboSiNoExiste(
        Puesto $puesto,
        PeriodoCobro $periodo,
        string $servicio,
        float $monto,
        string $glosa
    ): int {
        $existeActivo = Recibo::where('puesto_id', $puesto->id)
            ->where('periodo_id', $periodo->id)
            ->where('servicio', $servicio)
            ->where('estado', '!=', 'ANULADO')
            ->exists();

        if ($existeActivo) {
            return 0;
        }

        $ultimoId = (int) Recibo::max('id') + 1;
        $nroRecibo = str_pad((string) $ultimoId, 7, '0', STR_PAD_LEFT);
        $prefijo = $servicio === 'LUZ' ? 'L' : 'S';
        $codigo = strtoupper("{$prefijo}-{$periodo->anio}" . str_pad((string) $periodo->mes, 2, '0', STR_PAD_LEFT) . '-' . Str::random(6));

        Recibo::create([
            'nro_recibo' => $nroRecibo,
            'codigo_verificacion' => $codigo,
            'puesto_id' => $puesto->id,
            'periodo_id' => $periodo->id,
            'servicio' => $servicio,
            'snapshot_socio_id' => $puesto->socio->id,
            'snapshot_socio_nombre' => $puesto->socio->nombre_completo,
            'snapshot_socio_ci' => trim("{$puesto->socio->ci} {$puesto->socio->ci_expedido}"),
            'snapshot_puesto_numero' => $puesto->numero_puesto,
            'snapshot_sector_nombre' => $puesto->sector->nombre,
            'concepto_glosa' => $glosa,
            'monto' => $monto,
            'monto_literal' => $this->montoALiteral($monto),
            'estado' => 'PENDIENTE',
            'impreso' => false,
        ]);

        return 1;
    }

    public function registrarPagosEnLote(array $itemsPago, int $usuarioId): ArqueoDiario
    {
        return DB::transaction(function () use ($itemsPago, $usuarioId) {
            $sitiajeEf = 0;
            $sitiajeQr = 0;
            $luzEf = 0;
            $luzQr = 0;
            $sectores = [];
            $recibosProcesados = [];

            foreach ($itemsPago as $item) {
                $recibo = Recibo::where('id', $item['recibo_id'])
                    ->where('estado', 'PENDIENTE')
                    ->lockForUpdate()
                    ->first();

                if (!$recibo) {
                    continue;
                }

                $metodo = $item['metodo_pago'] ?? 'EFECTIVO';
                $qrPath = null;

                if ($metodo === 'QR' && isset($item['comprobante_qr']) && $item['comprobante_qr'] instanceof UploadedFile) {
                    $carpeta = 'cobranza/qr/' . date('Y/m');
                    $nombre = 'qr_' . $recibo->nro_recibo . '_' . Str::uuid() . '.' . $item['comprobante_qr']->extension();
                    Storage::disk('local')->putFileAs($carpeta, $item['comprobante_qr'], $nombre);
                    $qrPath = "{$carpeta}/{$nombre}";
                }

                $recibo->update([
                    'estado' => 'PAGADO',
                    'metodo_pago' => $metodo,
                    'nro_comprobante_qr' => $metodo === 'QR' ? ($item['nro_comprobante_qr'] ?? null) : null,
                    'comprobante_qr_path' => $qrPath,
                    'fecha_pago' => now(),
                    'cobrado_por_id' => $usuarioId,
                ]);

                $monto = (float) $recibo->monto;
                if ($recibo->servicio === 'SITIAJE') {
                    $metodo === 'QR' ? $sitiajeQr += $monto : $sitiajeEf += $monto;
                } else {
                    $metodo === 'QR' ? $luzQr += $monto : $luzEf += $monto;
                }

                $sectores[$recibo->snapshot_sector_nombre] = true;
                $recibosProcesados[] = $recibo;
            }

            $arqueo = ArqueoDiario::create([
                'fecha_arqueo' => now()->toDateString(),
                'usuario_id' => $usuarioId,
                'sectores_cobrados' => implode(', ', array_keys($sectores)),
                'cantidad_recibos' => count($recibosProcesados),
                'total_sitiaje_efectivo' => $sitiajeEf,
                'total_sitiaje_qr' => $sitiajeQr,
                'total_luz_efectivo' => $luzEf,
                'total_luz_qr' => $luzQr,
                'total_recaudado' => $sitiajeEf + $sitiajeQr + $luzEf + $luzQr,
            ]);

            foreach ($recibosProcesados as $rec) {
                $rec->update(['arqueo_id' => $arqueo->id]);
            }

            return $arqueo;
        });
    }

    public function anularRecibo(Recibo $recibo, string $motivo, int $usuarioId, ?string $ip): void
    {
        DB::transaction(function () use ($recibo, $motivo, $usuarioId, $ip) {
            $estadoAnterior = $recibo->toArray();

            $recibo->update([
                'estado' => 'ANULADO',
                'motivo_anulacion' => $motivo,
                'anulado_por_id' => $usuarioId,
                'fecha_anulacion' => now(),
            ]);

            AuditoriaLog::create([
                'usuario_id' => $usuarioId,
                'accion' => 'ANULAR_RECIBO',
                'tabla_afectada' => 'recibos',
                'registro_id' => $recibo->id,
                'motivo_obligatorio' => $motivo,
                'datos_anteriores' => $estadoAnterior,
                'datos_nuevos' => $recibo->fresh()->toArray(),
                'ip_address' => $ip,
            ]);
        });
    }





    public function registrarReciboMigrado(array $datos, ?UploadedFile $fotoRespaldo = null): Recibo
    {
        return DB::transaction(function () use ($datos, $fotoRespaldo) {
            $puesto = Puesto::with(['socio', 'sector'])->findOrFail($datos['puesto_id']);

            $periodo = PeriodoCobro::firstOrCreate(
                ['anio' => (int) $datos['anio'], 'mes' => (int) $datos['mes']],
                ['fecha_generacion' => now()->toDateString(), 'estado' => 'ABIERTO']
            );

            $existeActivo = Recibo::where('puesto_id', $puesto->id)
                ->where('periodo_id', $periodo->id)
                ->where('servicio', $datos['servicio'])
                ->where('estado', '!=', 'ANULADO')
                ->exists();

            if ($existeActivo) {
                throw \Illuminate\Validation\ValidationException::withMessages([
                    'mes' => 'Ya existe un recibo activo para este puesto, mes y servicio.',
                ]);
            }

            $fotoPath = null;
            if ($fotoRespaldo) {
                $carpeta = 'cobranza/migracion/' . date('Y/m');
                $contenido = file_get_contents($fotoRespaldo->getRealPath());
                $imagen = @imagecreatefromstring($contenido);
                $rutaDestino = "{$carpeta}/mig_" . Str::uuid() . '.jpg';

                if ($imagen !== false) {
                    if (imagesx($imagen) > 1400) {
                        $imagen = imagescale($imagen, 1400);
                    }
                    ob_start();
                    imagejpeg($imagen, null, 82);
                    $jpg = ob_get_clean();
                    imagedestroy($imagen);
                    Storage::disk('local')->put($rutaDestino, $jpg);
                } else {
                    Storage::disk('local')->put($rutaDestino, $contenido);
                }
                $fotoPath = $rutaDestino;
            }

            $ultimoId = (int) Recibo::max('id') + 1;
            $nroRecibo = 'MIG-' . str_pad((string) $ultimoId, 6, '0', STR_PAD_LEFT);
            $codigo = strtoupper('M-' . $periodo->anio . str_pad((string) $periodo->mes, 2, '0', STR_PAD_LEFT) . '-' . Str::random(6));
            $mesTexto = $this->nombreMes((int) $datos['mes']);
            $monto = (float) $datos['monto'];

            $glosaBase = $datos['servicio'] === 'LUZ'
                ? "Luz de {$mesTexto} {$periodo->anio} (Saldo Migrado)"
                : "Servicios Prestados de {$mesTexto} {$periodo->anio} (Saldo Migrado)";

            return Recibo::create([
                'nro_recibo' => $nroRecibo,
                'codigo_verificacion' => $codigo,
                'puesto_id' => $puesto->id,
                'periodo_id' => $periodo->id,
                'servicio' => $datos['servicio'],
                'snapshot_socio_id' => $puesto->socio->id,
                'snapshot_socio_nombre' => $puesto->socio->nombre_completo,
                'snapshot_socio_ci' => trim("{$puesto->socio->ci} {$puesto->socio->ci_expedido}"),
                'snapshot_puesto_numero' => $puesto->numero_puesto,
                'snapshot_sector_nombre' => $puesto->sector->nombre,
                'concepto_glosa' => $glosaBase,
                'monto' => $monto,
                'monto_literal' => $this->montoALiteral($monto),
                'estado' => 'PENDIENTE',
                'impreso' => true,
                'es_migrado' => true,
                'nro_recibo_fisico_antiguo' => $datos['nro_recibo_fisico_antiguo'] ?? null,
                'foto_respaldo_antiguo_path' => $fotoPath,
            ]);
        });
    }
}