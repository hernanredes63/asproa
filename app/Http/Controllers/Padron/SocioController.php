<?php

namespace App\Http\Controllers\Padron;

use App\Http\Controllers\Controller;
use App\Models\Puesto;
use App\Models\Sector;
use App\Models\Socio;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class SocioController extends Controller
{
    public function index(Request $request): Response
    {
        $sectorParam = $request->input('sector_id');
        $busqueda = trim((string) $request->input('buscar', ''));
        $estado = $request->input('estado', '');

        $sectores = Sector::where('activo', true)
            ->orderBy('orden_recorrido')
            ->orderBy('nombre')
            ->get()
            ->map(function (Sector $sector) {
                $puestosCount = DB::table('puestos')
                    ->where('sector_id', $sector->id)
                    ->count();

                $sociosCount = DB::table('puestos')
                    ->join('socios', 'socios.id', '=', 'puestos.socio_id')
                    ->where('puestos.sector_id', $sector->id)
                    ->whereNull('socios.deleted_at')
                    ->distinct('socios.id')
                    ->count('socios.id');

                $pendientesCiCount = DB::table('puestos')
                    ->join('socios', 'socios.id', '=', 'puestos.socio_id')
                    ->where('puestos.sector_id', $sector->id)
                    ->whereNull('socios.deleted_at')
                    ->where(function ($q) {
                        $q->whereNull('socios.ci_anverso_path')
                            ->orWhere('socios.ci', 'ilike', 'sin carnet%')
                            ->orWhere('socios.ci', 'ilike', 'S/CI-%');
                    })
                    ->distinct('socios.id')
                    ->count('socios.id');

                return [
                    'id' => $sector->id,
                    'nombre' => $sector->nombre,
                    'descripcion' => $sector->descripcion,
                    'orden_recorrido' => $sector->orden_recorrido,
                    'puestos_count' => $puestosCount,
                    'socios_count' => $sociosCount,
                    'pendientes_ci_count' => $pendientesCiCount,
                ];
            });

        $sinPuestoCount = Socio::doesntHave('puestos')->count();

        $modoVista = 'carpetas';
        $sectorActual = null;
        $socios = null;

        if ($sectorParam === 'sin_puesto') {
            $modoVista = 'sin_puesto';
        } elseif (!empty($sectorParam) && is_numeric($sectorParam)) {
            $sectorActual = $sectores->firstWhere('id', (int) $sectorParam);
            if ($sectorActual) {
                $modoVista = 'sector';
            }
        } elseif ($busqueda !== '') {
            $modoVista = 'busqueda_global';
        }

        if ($modoVista !== 'carpetas') {
            $query = Socio::with([
                'puestos' => fn ($q) => $q->with('sector')->orderBy('numero_puesto'),
            ]);

            if ($modoVista === 'sector') {
                $sectorIdInt = (int) $sectorActual['id'];
                $query->whereHas('puestos', fn ($q) => $q->where('sector_id', $sectorIdInt));

                if ($busqueda !== '') {
                    $query->where(function ($sub) use ($busqueda, $sectorIdInt) {
                        $sub->where('ci', 'ilike', "%{$busqueda}%")
                            ->orWhere('nombres', 'ilike', "%{$busqueda}%")
                            ->orWhere('apellidos', 'ilike', "%{$busqueda}%")
                            ->orWhereHas('puestos', fn ($p) => $p
                                ->where('sector_id', $sectorIdInt)
                                ->where('numero_puesto', 'ilike', "%{$busqueda}%"));
                    });
                }

                if ($estado !== '') {
                    $query->where('estado', $estado);
                }

                // Orden numérico correlativo según el puesto dentro del sector elegido
                $query->orderByRaw("
                    (
                        SELECT MIN(
                            CASE
                                WHEN regexp_replace(p.numero_puesto, '[^0-9]', '', 'g') <> ''
                                THEN CAST(regexp_replace(p.numero_puesto, '[^0-9]', '', 'g') AS INTEGER)
                                ELSE 999999
                            END
                        )
                        FROM puestos p
                        WHERE p.socio_id = socios.id AND p.sector_id = ?
                    ) ASC
                ", [$sectorIdInt])
                ->orderByRaw("
                    (
                        SELECT MIN(p.numero_puesto)
                        FROM puestos p
                        WHERE p.socio_id = socios.id AND p.sector_id = ?
                    ) ASC
                ", [$sectorIdInt])
                ->orderBy('apellidos');
            } elseif ($modoVista === 'sin_puesto') {
                $query->doesntHave('puestos');

                if ($busqueda !== '') {
                    $query->where(function ($sub) use ($busqueda) {
                        $sub->where('ci', 'ilike', "%{$busqueda}%")
                            ->orWhere('nombres', 'ilike', "%{$busqueda}%")
                            ->orWhere('apellidos', 'ilike', "%{$busqueda}%");
                    });
                }

                if ($estado !== '') {
                    $query->where('estado', $estado);
                }

                $query->orderBy('apellidos')->orderBy('nombres');
            } else {
                // Búsqueda global desde la pantalla inicial de carpetas
                $query->where(function ($sub) use ($busqueda) {
                    $sub->where('ci', 'ilike', "%{$busqueda}%")
                        ->orWhere('nombres', 'ilike', "%{$busqueda}%")
                        ->orWhere('apellidos', 'ilike', "%{$busqueda}%")
                        ->orWhereHas('puestos', fn ($p) => $p->where('numero_puesto', 'ilike', "%{$busqueda}%"));
                });

                if ($estado !== '') {
                    $query->where('estado', $estado);
                }

                $query->orderBy('apellidos')->orderBy('nombres');
            }

            $socios = $query->paginate(50)->withQueryString();
        }

        return Inertia::render('Padron/Socios', [
            'modoVista' => $modoVista,
            'sectores' => $sectores,
            'sectorActual' => $sectorActual,
            'sinPuestoCount' => $sinPuestoCount,
            'socios' => $socios,
            'filtros' => [
                'sector_id' => $sectorParam ? (string) $sectorParam : '',
                'buscar' => $busqueda,
                'estado' => $estado,
            ],
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'ci' => 'nullable|string|max:30|unique:socios,ci',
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
            // Campos opcionales para asignar puesto en el mismo paso
            'puesto_sector_id' => 'nullable|required_with:numero_puesto|exists:sectores,id',
            'numero_puesto' => 'nullable|string|max:30',
            'tarifa_luz_fija' => 'nullable|numeric|min:0',
        ]);

        $numeroPuesto = trim((string) ($data['numero_puesto'] ?? ''));
        $sectorId = $data['puesto_sector_id'] ?? null;

        if ($numeroPuesto !== '' && $sectorId) {
            $existePuesto = Puesto::where('sector_id', $sectorId)
                ->where('numero_puesto', $numeroPuesto)
                ->exists();

            if ($existePuesto) {
                throw ValidationException::withMessages([
                    'numero_puesto' => "El puesto #{$numeroPuesto} ya está asignado en ese sector.",
                ]);
            }
        }

        if (trim((string) ($data['ci'] ?? '')) === '') {
            $data['ci'] = $this->generarCodigoTemporalCi();
        } else {
            $data['ci'] = trim($data['ci']);
        }

        $tarifaLuz = $data['tarifa_luz_fija'] ?? 0;

        unset(
            $data['ci_archivos'],
            $data['puesto_sector_id'],
            $data['numero_puesto'],
            $data['tarifa_luz_fija']
        );

        if ($request->hasFile('ci_archivos')) {
            $archivos = $request->file('ci_archivos');
            $data['ci_anverso_path'] = $this->guardarArchivoCi($archivos[0], 'ci_1');
            $data['ci_reverso_path'] = isset($archivos[1])
                ? $this->guardarArchivoCi($archivos[1], 'ci_2')
                : null;
        }

        DB::transaction(function () use ($data, $numeroPuesto, $sectorId, $tarifaLuz) {
            $socio = Socio::create($data);

            if ($numeroPuesto !== '' && $sectorId) {
                $puesto = new Puesto();
                $puesto->sector_id = (int) $sectorId;
                $puesto->socio_id = $socio->id;
                $puesto->numero_puesto = $numeroPuesto;
                $puesto->estado = 'ACTIVO';
                $puesto->tarifa_luz_fija = (float) $tarifaLuz;
                $puesto->servicio_sitiaje_activo = true;
                $puesto->servicio_luz_activo = true;
                $puesto->save();
            }
        });

        return back()->with('success', $numeroPuesto !== ''
            ? "Socio y puesto #{$numeroPuesto} registrados correctamente."
            : 'Socio registrado correctamente.');
    }

    public function update(Request $request, Socio $socio): RedirectResponse
    {
        $data = $request->validate([
            'ci' => 'nullable|string|max:30|unique:socios,ci,' . $socio->id,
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

        if (trim((string) ($data['ci'] ?? '')) === '') {
            $data['ci'] = $this->esCiTemporal($socio->ci)
                ? $socio->ci
                : $this->generarCodigoTemporalCi();
        } else {
            $data['ci'] = trim($data['ci']);
        }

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

    private function generarCodigoTemporalCi(): string
    {
        $correlativo = Socio::withTrashed()->count() + 1;

        do {
            $codigo = 'S/CI-' . str_pad((string) $correlativo, 4, '0', STR_PAD_LEFT);
            $existe = Socio::withTrashed()->where('ci', $codigo)->exists();
            $correlativo++;
        } while ($existe);

        return $codigo;
    }

    private function esCiTemporal(?string $ci): bool
    {
        if (!$ci) {
            return true;
        }

        return Str::startsWith(Str::upper($ci), ['S/CI-', 'SIN CARNET']);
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
