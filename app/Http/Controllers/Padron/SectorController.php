<?php

namespace App\Http\Controllers\Padron;

use App\Http\Controllers\Controller;
use App\Models\Sector;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;

class SectorController extends Controller
{
    public function store(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'nombre' => 'required|string|max:100|unique:sectores,nombre',
            'descripcion' => 'nullable|string|max:255',
            'orden_recorrido' => 'required|integer|min:1|max:999',
        ]);

        Sector::create($data + ['activo' => true]);

        return back()->with('success', 'Sector registrado correctamente.');
    }

    public function update(Request $request, Sector $sector): RedirectResponse
    {
        $data = $request->validate([
            'nombre' => 'required|string|max:100|unique:sectores,nombre,' . $sector->id,
            'descripcion' => 'nullable|string|max:255',
            'orden_recorrido' => 'required|integer|min:1|max:999',
            'activo' => 'boolean',
        ]);

        $sector->update($data);

        return back()->with('success', 'Sector actualizado.');
    }

    public function destroy(Sector $sector): RedirectResponse
    {
        if ($sector->puestos()->exists()) {
            return back()->with('error', 'No se puede eliminar el sector porque tiene puestos asignados.');
        }

        $sector->delete();

        return back()->with('success', 'Sector eliminado.');
    }
}