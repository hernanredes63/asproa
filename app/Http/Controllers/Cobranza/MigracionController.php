<?php

namespace App\Http\Controllers\Cobranza;

use App\Http\Controllers\Controller;
use App\Models\AuditoriaLog;
use App\Models\Puesto;
use App\Models\Recibo;
use App\Models\Sector;
use App\Services\CobranzaService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class MigracionController extends Controller
{
    public function __construct(private CobranzaService $cobranza)
    {
    }

    public function index(Request $request): Response
    {
        $sectorId = $request->input('sector_id');
        $buscar = $request->input('buscar');

        $migrados = Recibo::with(['periodo', 'puesto'])
            ->where('es_migrado', true)
            ->where('estado', '!=', 'ANULADO')
            ->when($sectorId, fn ($q) => $q->whereHas('puesto', fn ($p) => $p->where('sector_id', $sectorId)))
            ->when($buscar, function ($q) use ($buscar) {
                $q->where(function ($sub) use ($buscar) {
                    $sub->where('snapshot_socio_nombre', 'ilike', "%{$buscar}%")
                        ->orWhere('snapshot_puesto_numero', 'ilike', "%{$buscar}%")
                        ->orWhere('nro_recibo_fisico_antiguo', 'ilike', "%{$buscar}%");
                });
            })
            ->orderByDesc('id')
            ->paginate(20)
            ->withQueryString();

        return Inertia::render('Cobranza/Migracion', [
            'migrados' => $migrados,
            'sectores' => Sector::where('activo', true)->orderBy('orden_recorrido')->get(),
            'puestos' => Puesto::with(['socio', 'sector'])
                ->whereIn('estado', ['ACTIVO', 'CERRADO_TEMPORAL', 'SUSPENDIDO'])
                ->orderBy('numero_puesto')
                ->get(),
            'filtros' => [
                'sector_id' => $sectorId ?? '',
                'buscar' => $buscar ?? '',
            ],
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'puesto_id' => 'required|exists:puestos,id',
            'servicio' => 'required|in:LUZ,SITIAJE',
            'anio' => 'required|integer|min:2020|max:2100',
            'mes' => 'required|integer|min:1|max:12',
            'monto' => 'required|numeric|min:0.5|max:99999.99',
            'nro_recibo_fisico_antiguo' => 'nullable|string|max:30',
            'foto_respaldo' => 'nullable|image|max:10240',
        ]);

        $recibo = $this->cobranza->registrarReciboMigrado($data, $request->file('foto_respaldo'));

        return back()->with('success', "Deuda histórica registrada ({$recibo->nro_recibo}) por Bs. " . number_format($recibo->monto, 2));
    }

    public function verRespaldo(Recibo $recibo): StreamedResponse
    {
        abort_if(
            !$recibo->foto_respaldo_antiguo_path || !Storage::disk('local')->exists($recibo->foto_respaldo_antiguo_path),
            404
        );

        return Storage::disk('local')->response($recibo->foto_respaldo_antiguo_path);
    }

    public function destroy(Request $request, Recibo $recibo): RedirectResponse
    {
        if (!$recibo->es_migrado || $recibo->estado !== 'PENDIENTE') {
            return back()->with('error', 'Solo se pueden eliminar recibos migrados que sigan pendientes de pago.');
        }

        $anterior = $recibo->toArray();

        if ($recibo->foto_respaldo_antiguo_path) {
            Storage::disk('local')->delete($recibo->foto_respaldo_antiguo_path);
        }

        AuditoriaLog::create([
            'usuario_id' => $request->user()->id,
            'accion' => 'ELIMINAR_MIGRACION_PENDIENTE',
            'tabla_afectada' => 'recibos',
            'registro_id' => $recibo->id,
            'motivo_obligatorio' => 'Corrección durante carga inicial de talonarios antiguos',
            'datos_anteriores' => $anterior,
            'datos_nuevos' => null,
            'ip_address' => $request->ip(),
        ]);

        $recibo->delete();

        return back()->with('success', 'Registro migrado eliminado.');
    }
}