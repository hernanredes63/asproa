<?php

use App\Http\Controllers\Admin\UsuarioController;
use App\Http\Controllers\Cobranza\CobranzaController;
use App\Http\Controllers\Cobranza\MigracionController;
use App\Http\Controllers\Padron\PuestoController;
use App\Http\Controllers\Padron\SectorController;
use App\Http\Controllers\Padron\SocioController;
use App\Http\Controllers\Padron\TraspasoController;
use App\Http\Controllers\ProfileController;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

Route::get('/', function () {
    return redirect()->route('login');
});

Route::get('/dashboard', function () {
    $mesActual = now()->month;
    $anioActual = now()->year;

    $periodoActual = DB::table('periodos_cobro')
        ->where('anio', $anioActual)
        ->where('mes', $mesActual)
        ->first();

    $recaudadoMes = 0;
    $pendienteMes = 0;

    if ($periodoActual) {
        $recaudadoMes = DB::table('recibos')
            ->where('periodo_id', $periodoActual->id)
            ->where('estado', 'PAGADO')
            ->sum('monto');

        $pendienteMes = DB::table('recibos')
            ->where('periodo_id', $periodoActual->id)
            ->where('estado', 'PENDIENTE')
            ->sum('monto');
    }

    return Inertia::render('Dashboard', [
        'resumen' => [
            'socios_activos' => DB::table('socios')->where('estado', 'ACTIVO')->whereNull('deleted_at')->count(),
            'puestos_activos' => DB::table('puestos')->whereIn('estado', ['ACTIVO', 'CERRADO_TEMPORAL'])->count(),
            'sectores_count' => DB::table('sectores')->where('activo', true)->count(),
            'recaudado_mes' => (float) $recaudadoMes,
            'pendiente_mes' => (float) $pendienteMes,
            'mora_total' => (float) DB::table('recibos')->where('estado', 'PENDIENTE')->sum('monto'),
        ],
    ]);
})->middleware(['auth', 'verified'])->name('dashboard');

Route::middleware('auth')->group(function () {
    Route::get('/profile', [ProfileController::class, 'edit'])->name('profile.edit');
    Route::patch('/profile', [ProfileController::class, 'update'])->name('profile.update');
    Route::delete('/profile', [ProfileController::class, 'destroy'])->name('profile.destroy');

    // Administración: Gestión de Usuarios y Roles (solo Administrador)
    Route::middleware('permission:usuarios.gestionar')->group(function () {
        Route::get('/usuarios', [UsuarioController::class, 'index'])->name('usuarios.index');
        Route::post('/usuarios', [UsuarioController::class, 'store'])->name('usuarios.store');
        Route::put('/usuarios/{usuario}', [UsuarioController::class, 'update'])->name('usuarios.update');
        Route::delete('/usuarios/{usuario}', [UsuarioController::class, 'destroy'])->name('usuarios.destroy');
    });

    // Módulo 1: Padrón de Socios, Cédulas, Puestos y Sectores
    Route::get('/socios', [SocioController::class, 'index'])->name('socios.index');
    Route::post('/socios', [SocioController::class, 'store'])->name('socios.store');
    Route::put('/socios/{socio}', [SocioController::class, 'update'])->name('socios.update');
    Route::delete('/socios/{socio}', [SocioController::class, 'destroy'])->name('socios.destroy');
    Route::get('/socios/{socio}/documento/{lado}', [SocioController::class, 'verDocumento'])->name('socios.documento');

    Route::get('/puestos', [PuestoController::class, 'index'])->name('puestos.index');
    Route::post('/puestos', [PuestoController::class, 'store'])->name('puestos.store');
    Route::put('/puestos/{puesto}', [PuestoController::class, 'update'])->name('puestos.update');
    Route::delete('/puestos/{puesto}', [PuestoController::class, 'destroy'])->name('puestos.destroy');

    Route::post('/sectores', [SectorController::class, 'store'])->name('sectores.store');
    Route::put('/sectores/{sector}', [SectorController::class, 'update'])->name('sectores.update');
    Route::delete('/sectores/{sector}', [SectorController::class, 'destroy'])->name('sectores.destroy');

    // Módulo 1.3: Traspasos de Puestos
    Route::get('/traspasos', [TraspasoController::class, 'index'])->name('traspasos.index');
    Route::post('/traspasos', [TraspasoController::class, 'store'])->name('traspasos.store');
    Route::post('/traspasos/sancionar-irregular', [TraspasoController::class, 'sancionarIrregular'])->name('traspasos.sancionar');
    Route::get('/traspasos/{traspaso}/respaldo', [TraspasoController::class, 'verRespaldo'])->name('traspasos.respaldo');

    // Módulo 3: Cobranza por Lotes, Recibos PDF y Rendición
    Route::get('/cobranza/lotes', [CobranzaController::class, 'lotes'])->name('cobranza.lotes');
    Route::post('/cobranza/generar-mes', [CobranzaController::class, 'generarMes'])->name('cobranza.generar-mes');
    Route::post('/cobranza/adelantar-meses', [CobranzaController::class, 'adelantarMeses'])->name('cobranza.adelantar-meses');
    Route::get('/cobranza/imprimir-lote', [CobranzaController::class, 'imprimirLotePdf'])->name('cobranza.imprimir-lote');
    Route::get('/cobranza/recibo/{recibo}/pdf', [CobranzaController::class, 'verReciboPdf'])->name('cobranza.recibo.pdf');
    Route::get('/cobranza/rendicion', [CobranzaController::class, 'rendicion'])->name('cobranza.rendicion');
    Route::post('/cobranza/registrar-pagos', [CobranzaController::class, 'registrarPagos'])->name('cobranza.registrar-pagos');
    Route::post('/cobranza/recibo/{recibo}/anular', [CobranzaController::class, 'anular'])->name('cobranza.recibo.anular');
    Route::get('/cobranza/recibo/{recibo}/qr', [CobranzaController::class, 'verComprobanteQr'])->name('cobranza.recibo.qr');

    // Módulo 4: Migración de Talonarios Antiguos
    Route::get('/cobranza/migracion', [MigracionController::class, 'index'])->name('cobranza.migracion');
    Route::post('/cobranza/migracion', [MigracionController::class, 'store'])->name('cobranza.migracion.store');
    Route::get('/cobranza/migracion/{recibo}/respaldo', [MigracionController::class, 'verRespaldo'])->name('cobranza.migracion.respaldo');
    Route::delete('/cobranza/migracion/{recibo}', [MigracionController::class, 'destroy'])->name('cobranza.migracion.destroy');
});

require __DIR__.'/auth.php';