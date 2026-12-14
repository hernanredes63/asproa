<?php

namespace App\Http\Controllers\Padron;

use App\Http\Controllers\Controller;
use App\Models\Socio;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class SocioController extends Controller
{
    public function index(Request $request): Response
    {
        $busqueda = $request->input('buscar');
        $estado = $request->input('estado');

        $socios = Socio::with(['puestos.sector'])
            ->when($busqueda, function ($q) use ($busqueda) {
                $q->where(function ($sub) use ($busqueda) {
                    $sub->where('ci', 'ilike', "%{$busqueda}%")
                        ->orWhere('nombres', 'ilike', "%{$busqueda}%")
                        ->orWhere('apellidos', 'ilike', "%{$busqueda}%")
                        ->orWhereHas('puestos', fn ($p) => $p->where('numero_puesto', 'ilike', "%{$busqueda}%"));
                });
            })
            ->when($estado, fn ($q) => $q->where('estado', $estado))
            ->orderBy('apellidos')
            ->orderBy('nombres')
            ->paginate(20)
            ->withQueryString();

        return Inertia::render('Padron/Socios', [
            'socios' => $socios,
            'filtros' => [
                'buscar' => $busqueda ?? '',
                'estado' => $estado ?? '',
            ],
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'ci' => 'required|string|max:30|unique:socios,ci',
            'ci_expedido' => 'nullable|string|max:10',
            'nombres' => 'required|string|max:120',
            'apellidos' => 'required|string|max:120',
            'telefono' => 'nullable|string|max:30',
            'direccion' => 'nullable|string|max:255',
            'fecha_ingreso' => 'nullable|date',
            'estado' => 'required|in:ACTIVO,DESCONOCIDO,INACTIVO',
            'observaciones' => 'nullable|string',
            'ci_archivos' => 'nullable|array|max:2',
            'ci_archivos.*' => 'file|mimes:jpg,jpeg,png,webp,pdf|max:10240',
        ]);

        unset($data['ci_archivos']);

        if ($request->hasFile('ci_archivos')) {
            $archivos = $request->file('ci_archivos');
            $data['ci_anverso_path'] = $this->guardarArchivoCi($archivos[0], 'ci_1');
            $data['ci_reverso_path'] = isset($archivos[1])
                ? $this->guardarArchivoCi($archivos[1], 'ci_2')
                : null;
        }

        Socio::create($data);

        return back()->with('success', 'Socio registrado correctamente.');
    }

    public function update(Request $request, Socio $socio): RedirectResponse
    {
        $data = $request->validate([
            'ci' => 'required|string|max:30|unique:socios,ci,' . $socio->id,
            'ci_expedido' => 'nullable|string|max:10',
            'nombres' => 'required|string|max:120',
            'apellidos' => 'required|string|max:120',
            'telefono' => 'nullable|string|max:30',
            'direccion' => 'nullable|string|max:255',
            'fecha_ingreso' => 'nullable|date',
            'estado' => 'required|in:ACTIVO,DESCONOCIDO,INACTIVO',
            'observaciones' => 'nullable|string',
            'ci_archivos' => 'nullable|array|max:2',
            'ci_archivos.*' => 'file|mimes:jpg,jpeg,png,webp,pdf|max:10240',
        ]);

        unset($data['ci_archivos']);

        if ($request->hasFile('ci_archivos')) {
            if ($socio->ci_anverso_path) {
                Storage::disk('local')->delete($socio->ci_anverso_path);
            }
            if ($socio->ci_reverso_path) {
                Storage::disk('local')->delete($socio->ci_reverso_path);
            }

            $archivos = $request->file('ci_archivos');
            $data['ci_anverso_path'] = $this->guardarArchivoCi($archivos[0], 'ci_1');
            $data['ci_reverso_path'] = isset($archivos[1])
                ? $this->guardarArchivoCi($archivos[1], 'ci_2')
                : null;
        }

        $socio->update($data);

        return back()->with('success', 'Datos del socio actualizados.');
    }

    public function destroy(Socio $socio): RedirectResponse
    {
        if ($socio->puestos()->exists()) {
            return back()->with('error', 'No se puede eliminar un socio que aún tiene puestos a su nombre.');
        }

        $socio->delete();

        return back()->with('success', 'Socio dado de baja del padrón.');
    }

    public function verDocumento(Socio $socio, string $lado): StreamedResponse
    {
        $path = $lado === 'reverso' ? $socio->ci_reverso_path : $socio->ci_anverso_path;

        abort_if(!$path || !Storage::disk('local')->exists($path), 404);

        return Storage::disk('local')->response($path);
    }

    private function guardarArchivoCi($file, string $prefijo): string
    {
        $carpeta = 'socios/ci/' . date('Y/m');

        if ($file->getMimeType() === 'application/pdf') {
            $nombrePdf = $prefijo . '_' . Str::uuid() . '.pdf';
            Storage::disk('local')->putFileAs($carpeta, $file, $nombrePdf);
            return "{$carpeta}/{$nombrePdf}";
        }

        $contenido = file_get_contents($file->getRealPath());
        $imagen = @imagecreatefromstring($contenido);
        $rutaDestino = "{$carpeta}/{$prefijo}_" . Str::uuid() . '.jpg';

        if ($imagen !== false) {
            $ancho = imagesx($imagen);
            if ($ancho > 1400) {
                $imagen = imagescale($imagen, 1400);
            }
            ob_start();
            imagejpeg($imagen, null, 82);
            $jpgComprimido = ob_get_clean();
            imagedestroy($imagen);

            Storage::disk('local')->put($rutaDestino, $jpgComprimido);
            return $rutaDestino;
        }

        Storage::disk('local')->put($rutaDestino, $contenido);
        return $rutaDestino;
    }
}