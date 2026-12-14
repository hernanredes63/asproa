<?php

namespace App\Http\Controllers\Padron;

use App\Http\Controllers\Controller;
use App\Models\Puesto;
use App\Models\Sector;
use App\Models\Socio;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class PuestoController extends Controller
{
    public function index(Request $request): Response
    {
        $sectorId = $request->input('sector_id');
        $buscar = $request->input('buscar');

        $puestos = Puesto::with(['sector', 'socio'])
            ->when($sectorId, fn ($q) => $q->where('sector_id', $sectorId))
            ->when($buscar, function ($q) use ($buscar) {
                $q->where(function ($sub) use ($buscar) {
                    $sub->where('numero_puesto', 'ilike', "%{$buscar}%")
                        ->orWhereHas('socio', function ($s) use ($buscar) {
                            $s->where('nombres', 'ilike', "%{$buscar}%")
                              ->orWhere('apellidos', 'ilike', "%{$buscar}%")
                              ->orWhere('ci', 'ilike', "%{$buscar}%");
                        });
                });
            })
            ->join('sectores', 'puestos.sector_id', '=', 'sectores.id')
            ->orderBy('sectores.orden_recorrido')
            ->orderBy('puestos.numero_puesto')
            ->select('puestos.*')
            ->paginate(25)
            ->withQueryString();

        return Inertia::render('Padron/PuestosSectores', [
            'puestos' => $puestos,
            'sectores' => Sector::withCount('puestos')->orderBy('orden_recorrido')->get(),
            'socios' => Socio::where('estado', 'ACTIVO')
                ->orderBy('apellidos')
                ->orderBy('nombres')
                ->get(['id', 'ci', 'nombres', 'apellidos']),
            'filtros' => [
                'sector_id' => $sectorId ?? '',
                'buscar' => $buscar ?? '',
            ],
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'numero_puesto' => 'required|string|max:30',
            'sector_id' => 'required|exists:sectores,id',
            'socio_id' => 'required|exists:socios,id',
            'estado' => 'required|in:ACTIVO,CERRADO_TEMPORAL,SUSPENDIDO',
            'tarifa_luz_fija' => 'required|numeric|min:0|max:9999.99',
            'servicio_sitiaje_activo' => 'boolean',
            'servicio_luz_activo' => 'boolean',
            'observaciones' => 'nullable|string',
        ]);

        $existe = Puesto::where('sector_id', $data['sector_id'])
            ->where('numero_puesto', $data['numero_puesto'])
            ->exists();

        if ($existe) {
            return back()->withErrors(['numero_puesto' => 'Ya existe ese número de puesto en el sector seleccionado.']);
        }

        if ($data['estado'] === 'CERRADO_TEMPORAL') {
            $data['fecha_cierre_temporal'] = now()->toDateString();
        }

        Puesto::create($data);

        return back()->with('success', 'Puesto registrado y asignado al socio.');
    }

    public function update(Request $request, Puesto $puesto): RedirectResponse
    {
        $data = $request->validate([
            'numero_puesto' => 'required|string|max:30',
            'sector_id' => 'required|exists:sectores,id',
            'socio_id' => 'required|exists:socios,id',
            'estado' => 'required|in:ACTIVO,CERRADO_TEMPORAL,SUSPENDIDO',
            'tarifa_luz_fija' => 'required|numeric|min:0|max:9999.99',
            'servicio_sitiaje_activo' => 'boolean',
            'servicio_luz_activo' => 'boolean',
            'observaciones' => 'nullable|string',
        ]);

        $existe = Puesto::where('sector_id', $data['sector_id'])
            ->where('numero_puesto', $data['numero_puesto'])
            ->where('id', '!=', $puesto->id)
            ->exists();

        if ($existe) {
            return back()->withErrors(['numero_puesto' => 'Ya existe otro puesto con ese número en el sector.']);
        }

        if ($data['estado'] === 'CERRADO_TEMPORAL' && $puesto->estado !== 'CERRADO_TEMPORAL') {
            $data['fecha_cierre_temporal'] = now()->toDateString();
        } elseif ($data['estado'] !== 'CERRADO_TEMPORAL') {
            $data['fecha_cierre_temporal'] = null;
        }

        $puesto->update($data);

        return back()->with('success', 'Puesto actualizado correctamente.');
    }

    public function destroy(Puesto $puesto): RedirectResponse
    {
        $puesto->delete();

        return back()->with('success', 'Puesto eliminado.');
    }
}