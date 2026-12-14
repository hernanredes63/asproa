<?php

namespace App\Http\Controllers\Padron;

use App\Http\Controllers\Controller;
use App\Models\AuditoriaLog;
use App\Models\Puesto;
use App\Models\Recibo;
use App\Models\Socio;
use App\Models\TraspasoHistorial;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class TraspasoController extends Controller
{
    public function index(Request $request): Response
    {
        $buscar = $request->input('buscar');

        $traspasos = TraspasoHistorial::with([
            'puesto.sector',
            'socioAnterior',
            'socioNuevo',
            'usuario',
        ])
            ->when($buscar, function ($q) use ($buscar) {
                $q->where(function ($sub) use ($buscar) {
                    $sub->whereHas('puesto', fn ($p) => $p->where('numero_puesto', 'ilike', "%{$buscar}%"))
                        ->orWhereHas('socioAnterior', fn ($s) => $s->where('nombres', 'ilike', "%{$buscar}%")->orWhere('apellidos', 'ilike', "%{$buscar}%")->orWhere('ci', 'ilike', "%{$buscar}%"))
                        ->orWhereHas('socioNuevo', fn ($s) => $s->where('nombres', 'ilike', "%{$buscar}%")->orWhere('apellidos', 'ilike', "%{$buscar}%")->orWhere('ci', 'ilike', "%{$buscar}%"));
                });
            })
            ->orderByDesc('fecha_traspaso')
            ->orderByDesc('id')
            ->paginate(20)
            ->withQueryString();

        $puestos = Puesto::with(['sector', 'socio'])
            ->withCount(['recibos as recibos_pendientes_count' => fn ($q) => $q->where('estado', 'PENDIENTE')])
            ->withSum(['recibos as deuda_pendiente_total' => fn ($q) => $q->where('estado', 'PENDIENTE')], 'monto')
            ->join('sectores', 'puestos.sector_id', '=', 'sectores.id')
            ->orderBy('sectores.orden_recorrido')
            ->orderBy('puestos.numero_puesto')
            ->select('puestos.*')
            ->get();

        return Inertia::render('Padron/Traspasos', [
            'traspasos' => $traspasos,
            'puestos' => $puestos,
            'socios' => Socio::where('estado', 'ACTIVO')
                ->orderBy('apellidos')
                ->orderBy('nombres')
                ->get(['id', 'ci', 'ci_expedido', 'nombres', 'apellidos']),
            'filtros' => [
                'buscar' => $buscar ?? '',
            ],
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'puesto_id' => 'required|exists:puestos,id',
            'socio_nuevo_id' => 'required|exists:socios,id',
            'tipo_traspaso' => 'required|in:REGULAR_ADMINISTRACION,REGULARIZACION_POSTERIOR',
            'fecha_traspaso' => 'required|date',
            'observaciones' => 'nullable|string|max:1000',
            'documento_respaldo' => 'nullable|file|mimes:jpg,jpeg,png,webp,pdf|max:10240',
        ]);

        DB::transaction(function () use ($data, $request) {
            $puesto = Puesto::with(['socio', 'sector'])->lockForUpdate()->findOrFail($data['puesto_id']);

            if ((int) $puesto->socio_id === (int) $data['socio_nuevo_id']) {
                throw ValidationException::withMessages([
                    'socio_nuevo_id' => 'El nuevo titular debe ser distinto al socio propietario actual.',
                ]);
            }

            $deudaPendiente = Recibo::where('puesto_id', $puesto->id)
                ->where('estado', 'PENDIENTE')
                ->sum('monto');

            if ($data['tipo_traspaso'] === 'REGULAR_ADMINISTRACION' && (float) $deudaPendiente > 0) {
                throw ValidationException::withMessages([
                    'puesto_id' => 'Traspaso bloqueado: el puesto mantiene una deuda pendiente de Bs. ' . number_format((float) $deudaPendiente, 2) . '. Debe quedar en deuda cero.',
                ]);
            }

            $docPath = null;
            if ($request->hasFile('documento_respaldo')) {
                $archivo = $request->file('documento_respaldo');
                $carpeta = 'traspasos/documentos/' . date('Y/m');
                $nombre = 'traspaso_' . $puesto->numero_puesto . '_' . Str::uuid() . '.' . $archivo->extension();
                Storage::disk('local')->putFileAs($carpeta, $archivo, $nombre);
                $docPath = "{$carpeta}/{$nombre}";
            }

            $socioAnteriorId = $puesto->socio_id;
            $estadoAnterior = $puesto->toArray();

            $traspaso = TraspasoHistorial::create([
                'puesto_id' => $puesto->id,
                'socio_anterior_id' => $socioAnteriorId,
                'socio_nuevo_id' => $data['socio_nuevo_id'],
                'tipo_traspaso' => $data['tipo_traspaso'],
                'fecha_traspaso' => $data['fecha_traspaso'],
                'documento_respaldo_path' => $docPath,
                'observaciones' => $data['observaciones'] ?? null,
                'usuario_id' => $request->user()->id,
            ]);

            $puesto->update([
                'socio_id' => $data['socio_nuevo_id'],
                'estado' => 'ACTIVO',
                'servicio_sitiaje_activo' => true,
                'servicio_luz_activo' => true,
                'fecha_cierre_temporal' => null,
            ]);

            AuditoriaLog::create([
                'usuario_id' => $request->user()->id,
                'accion' => 'TRASPASO_PUESTO',
                'tabla_afectada' => 'puestos',
                'registro_id' => $puesto->id,
                'motivo_obligatorio' => $data['observaciones'] ?: "Traspaso ({$data['tipo_traspaso']}) registrado en administración",
                'datos_anteriores' => $estadoAnterior,
                'datos_nuevos' => ['traspaso_id' => $traspaso->id, 'puesto' => $puesto->fresh()->toArray()],
                'ip_address' => $request->ip(),
            ]);
        });

        return back()->with('success', 'Traspaso de puesto registrado y titularidad actualizada.');
    }

    public function sancionarIrregular(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'puesto_id' => 'required|exists:puestos,id',
            'desconocer_socio' => 'boolean',
            'motivo' => 'required|string|min:5|max:1000',
        ]);

        DB::transaction(function () use ($data, $request) {
            $puesto = Puesto::with('socio')->lockForUpdate()->findOrFail($data['puesto_id']);
            $anterior = ['puesto' => $puesto->toArray(), 'socio' => $puesto->socio?->toArray()];

            $puesto->update([
                'estado' => 'SUSPENDIDO',
                'servicio_sitiaje_activo' => false,
                'servicio_luz_activo' => false,
                'observaciones' => trim(($puesto->observaciones ? $puesto->observaciones . ' | ' : '') . 'SUSPENDIDO POR TRASPASO IRREGULAR: ' . $data['motivo']),
            ]);

            if ($request->boolean('desconocer_socio') && $puesto->socio) {
                $puesto->socio->update([
                    'estado' => 'DESCONOCIDO',
                    'observaciones' => trim(($puesto->socio->observaciones ? $puesto->socio->observaciones . ' | ' : '') . 'DESCONOCIDO: ' . $data['motivo']),
                ]);
            }

            AuditoriaLog::create([
                'usuario_id' => $request->user()->id,
                'accion' => 'SUSPENSION_TRASPASO_IRREGULAR',
                'tabla_afectada' => 'puestos',
                'registro_id' => $puesto->id,
                'motivo_obligatorio' => $data['motivo'],
                'datos_anteriores' => $anterior,
                'datos_nuevos' => ['puesto' => $puesto->fresh()->toArray(), 'socio' => $puesto->socio?->fresh()->toArray()],
                'ip_address' => $request->ip(),
            ]);
        });

        return back()->with('success', 'Puesto suspendido por traspaso fuera de administración y registrado en auditoría.');
    }

    public function verRespaldo(TraspasoHistorial $traspaso): StreamedResponse
    {
        abort_if(
            !$traspaso->documento_respaldo_path || !Storage::disk('local')->exists($traspaso->documento_respaldo_path),
            404
        );

        return Storage::disk('local')->response($traspaso->documento_respaldo_path);
    }
}