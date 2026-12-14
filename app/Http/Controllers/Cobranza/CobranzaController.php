<?php

namespace App\Http\Controllers\Cobranza;

use App\Http\Controllers\Controller;
use App\Models\ConfiguracionSistema;
use App\Models\PeriodoCobro;
use App\Models\Puesto;
use App\Models\Recibo;
use App\Models\Sector;
use App\Services\CobranzaService;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class CobranzaController extends Controller
{
    public function __construct(private CobranzaService $cobranza)
    {
    }

    public function lotes(Request $request): Response
    {
        $periodos = PeriodoCobro::orderByDesc('anio')->orderByDesc('mes')->get();
        $sectores = Sector::where('activo', true)->orderBy('orden_recorrido')->get();

        $periodoId = $request->input('periodo_id', $periodos->first()?->id);
        $sectorId = $request->input('sector_id', $sectores->first()?->id);
        $servicio = $request->input('servicio', 'LUZ');

        $recibos = collect();
        if ($periodoId && $sectorId) {
            $recibos = Recibo::with('puesto')
                ->where('periodo_id', $periodoId)
                ->where('servicio', $servicio)
                ->whereHas('puesto', fn ($q) => $q->where('sector_id', $sectorId))
                ->orderBy('snapshot_puesto_numero')
                ->get();
        }

        return Inertia::render('Cobranza/Lotes', [
            'periodos' => $periodos,
            'sectores' => $sectores,
            'puestos' => Puesto::with(['socio', 'sector'])
                ->whereIn('estado', ['ACTIVO', 'CERRADO_TEMPORAL'])
                ->orderBy('numero_puesto')
                ->get(),
            'recibos' => $recibos,
            'filtros' => [
                'periodo_id' => $periodoId ? (int) $periodoId : '',
                'sector_id' => $sectorId ? (int) $sectorId : '',
                'servicio' => $servicio,
            ],
        ]);
    }

    public function generarMes(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'anio' => 'required|integer|min:2024|max:2100',
            'mes' => 'required|integer|min:1|max:12',
        ]);

        $resultado = $this->cobranza->generarLotePeriodo((int) $data['anio'], (int) $data['mes']);

        return back()->with('success', "Periodo generado. Se crearon {$resultado['creados']} recibos nuevos.");
    }

    public function adelantarMeses(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'puesto_id' => 'required|exists:puestos,id',
            'anio_inicio' => 'required|integer|min:2024|max:2100',
            'mes_inicio' => 'required|integer|min:1|max:12',
            'cantidad_meses' => 'required|integer|min:1|max:12',
        ]);

        $anio = (int) $data['anio_inicio'];
        $mes = (int) $data['mes_inicio'];
        $totalCreados = 0;

        for ($i = 0; $i < (int) $data['cantidad_meses']; $i++) {
            $res = $this->cobranza->generarLotePeriodo($anio, $mes, (int) $data['puesto_id']);
            $totalCreados += $res['creados'];
            $mes++;
            if ($mes > 12) {
                $mes = 1;
                $anio++;
            }
        }

        return back()->with('success', "Se generaron {$totalCreados} recibos individuales por meses adelantados.");
    }

    public function imprimirLotePdf(Request $request)
    {
        $data = $request->validate([
            'periodo_id' => 'required|exists:periodos_cobro,id',
            'sector_id' => 'required|exists:sectores,id',
            'servicio' => 'required|in:LUZ,SITIAJE',
            'solo_no_impresos' => 'nullable|boolean',
        ]);

        $query = Recibo::with('periodo')
            ->where('periodo_id', $data['periodo_id'])
            ->where('servicio', $data['servicio'])
            ->where('estado', 'PENDIENTE')
            ->whereHas('puesto', fn ($q) => $q->where('sector_id', $data['sector_id']))
            ->orderBy('snapshot_puesto_numero');

        if ($request->boolean('solo_no_impresos')) {
            $query->where('impreso', false);
        }

        $recibos = $query->get();
        abort_if($recibos->isEmpty(), 404, 'No hay recibos pendientes para imprimir en este lote.');

        Recibo::whereIn('id', $recibos->pluck('id'))
            ->where('impreso', false)
            ->update(['impreso' => true, 'fecha_impresion' => now()]);

        $pdf = Pdf::loadView('pdf.recibos_lote', [
            'recibos' => $recibos,
            'config' => ConfiguracionSistema::first(),
        ])->setPaper('letter', 'portrait');

        $sector = Sector::find($data['sector_id']);
        return $pdf->stream("Lote_{$data['servicio']}_{$sector->nombre}.pdf");
    }

    public function verReciboPdf(Recibo $recibo)
    {
        $recibo->load('periodo');

        $pdf = Pdf::loadView('pdf.recibos_lote', [
            'recibos' => collect([$recibo]),
            'config' => ConfiguracionSistema::first(),
        ])->setPaper('letter', 'portrait');

        return $pdf->stream("Recibo_{$recibo->nro_recibo}.pdf");
    }

    public function rendicion(Request $request): Response
    {
        $periodos = PeriodoCobro::orderByDesc('anio')->orderByDesc('mes')->get();
        $sectores = Sector::where('activo', true)->orderBy('orden_recorrido')->get();

        $periodoId = $request->input('periodo_id', $periodos->first()?->id);
        $sectorId = $request->input('sector_id', $sectores->first()?->id);
        $servicio = $request->input('servicio', 'LUZ');

        $recibos = collect();
        if ($periodoId && $sectorId) {
            $recibos = Recibo::where('periodo_id', $periodoId)
                ->where('servicio', $servicio)
                ->where('estado', '!=', 'ANULADO')
                ->whereHas('puesto', fn ($q) => $q->where('sector_id', $sectorId))
                ->orderBy('snapshot_puesto_numero')
                ->get();
        }

        return Inertia::render('Cobranza/Rendicion', [
            'periodos' => $periodos,
            'sectores' => $sectores,
            'recibos' => $recibos,
            'filtros' => [
                'periodo_id' => $periodoId ? (int) $periodoId : '',
                'sector_id' => $sectorId ? (int) $sectorId : '',
                'servicio' => $servicio,
            ],
        ]);
    }

    public function registrarPagos(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'pagos' => 'required|array|min:1',
            'pagos.*.recibo_id' => 'required|exists:recibos,id',
            'pagos.*.metodo_pago' => 'required|in:EFECTIVO,QR',
            'pagos.*.nro_comprobante_qr' => 'nullable|string|max:80',
            'pagos.*.comprobante_qr' => 'nullable|image|max:8192',
        ]);

        $arqueo = $this->cobranza->registrarPagosEnLote($data['pagos'], $request->user()->id);

        return back()->with('success', "Cobranza registrada ({$arqueo->cantidad_recibos} recibos). Arqueo Diario #{$arqueo->id} por Bs. " . number_format($arqueo->total_recaudado, 2));
    }

    public function anular(Request $request, Recibo $recibo): RedirectResponse
    {
        $data = $request->validate([
            'motivo_anulacion' => 'required|string|min:5|max:500',
        ]);

        $this->cobranza->anularRecibo($recibo, $data['motivo_anulacion'], $request->user()->id, $request->ip());

        return back()->with('success', "Recibo N.º {$recibo->nro_recibo} anulado y registrado en auditoría.");
    }

    public function verComprobanteQr(Recibo $recibo): StreamedResponse
    {
        abort_if(!$recibo->comprobante_qr_path || !Storage::disk('local')->exists($recibo->comprobante_qr_path), 404);

        return Storage::disk('local')->response($recibo->comprobante_qr_path);
    }
}