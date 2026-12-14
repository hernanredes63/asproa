import { useState } from 'react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, router, useForm } from '@inertiajs/react';

export default function Lotes({ periodos, sectores, puestos, recibos, filtros }) {
    const [periodoId, setPeriodoId] = useState(filtros.periodo_id || '');
    const [sectorId, setSectorId] = useState(filtros.sector_id || '');
    const [servicio, setServicio] = useState(filtros.servicio || 'LUZ');

    const [modalGenerar, setModalGenerar] = useState(false);
    const [modalAdelanto, setModalAdelanto] = useState(false);
    const [reciboAnular, setReciboAnular] = useState(null);

    const formMes = useForm({
        anio: new Date().getFullYear(),
        mes: new Date().getMonth() + 1,
    });

    const formAdelanto = useForm({
        puesto_id: '',
        anio_inicio: new Date().getFullYear(),
        mes_inicio: new Date().getMonth() + 1,
        cantidad_meses: 2,
    });

    const formAnular = useForm({
        motivo_anulacion: '',
    });

    const aplicarFiltros = (nuevoPeriodo = periodoId, nuevoSector = sectorId, nuevoServicio = servicio) => {
        router.get(
            route('cobranza.lotes'),
            { periodo_id: nuevoPeriodo, sector_id: nuevoSector, servicio: nuevoServicio },
            { preserveState: true, replace: true }
        );
    };

    const generarPeriodo = (e) => {
        e.preventDefault();
        formMes.post(route('cobranza.generar-mes'), {
            onSuccess: () => setModalGenerar(false),
        });
    };

    const generarAdelanto = (e) => {
        e.preventDefault();
        formAdelanto.post(route('cobranza.adelantar-meses'), {
            onSuccess: () => setModalAdelanto(false),
        });
    };

    const confirmarAnulacion = (e) => {
        e.preventDefault();
        formAnular.post(route('cobranza.recibo.anular', reciboAnular.id), {
            onSuccess: () => {
                setReciboAnular(null);
                formAnular.reset();
            },
        });
    };

    const urlImprimirLote = (soloNuevos = false) => {
        if (!periodoId || !sectorId) return '#';
        return route('cobranza.imprimir-lote', {
            periodo_id: periodoId,
            sector_id: sectorId,
            servicio,
            solo_no_impresos: soloNuevos ? 1 : 0,
        });
    };

    return (
        <AuthenticatedLayout header="Cobranza Mensual por Lotes (Luz y Sitiaje)">
            <Head title="Lotes de Cobranza - A.S.P.R.O.A."/>

            <div className="space-y-4">
                {/* Acciones principales */}
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                    <div className="flex flex-wrap gap-2">
                        <button
                            type="button"
                            onClick={() => setModalGenerar(true)}
                            className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                        >
                            + Generar Cobros del Mes (Día 28)
                        </button>
                        <button
                            type="button"
                            onClick={() => setModalAdelanto(true)}
                            className="rounded-lg bg-sky-600 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-700"
                        >
                            + Pago Adelantado (Varios Meses)
                        </button>
                    </div>

                    {recibos.length > 0 && (
                        <div className="flex flex-wrap gap-2">
                            <a
                                href={urlImprimirLote(true)}
                                target="_blank"
                                rel="noreferrer"
                                className="rounded-lg bg-amber-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-amber-700"
                            >
                                Imprimir Solo No Impresos (PDF)
                            </a>
                            <a
                                href={urlImprimirLote(false)}
                                target="_blank"
                                rel="noreferrer"
                                className="rounded-lg bg-slate-800 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-700"
                            >
                                Imprimir Todo el Lote Pendiente
                            </a>
                        </div>
                    )}
                </div>

                {/* Filtros de Sector y Servicio */}
                <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-3">
                    <div>
                        <label className="block text-xs font-medium text-slate-600">Periodo</label>
                        <select
                            value={periodoId}
                            onChange={(e) => {
                                setPeriodoId(e.target.value);
                                aplicarFiltros(e.target.value, sectorId, servicio);
                            }}
                            className="mt-1 w-full rounded-lg border-slate-300 text-sm"
                        >
                            <option value="">Seleccione periodo...</option>
                            {periodos.map((p) => (
                                <option key={p.id} value={p.id}>
                                    Mes {String(p.mes).padStart(2, '0')} / {p.anio}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div>
                        <label className="block text-xs font-medium text-slate-600">Sector de Recorrido</label>
                        <select
                            value={sectorId}
                            onChange={(e) => {
                                setSectorId(e.target.value);
                                aplicarFiltros(periodoId, e.target.value, servicio);
                            }}
                            className="mt-1 w-full rounded-lg border-slate-300 text-sm"
                        >
                            <option value="">Seleccione sector...</option>
                            {sectores.map((s) => (
                                <option key={s.id} value={s.id}>
                                    {s.orden_recorrido}. {s.nombre}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div>
                        <label className="block text-xs font-medium text-slate-600">Servicio a Cobrar</label>
                        <div className="mt-1 grid grid-cols-2 gap-2">
                            {['LUZ', 'SITIAJE'].map((srv) => (
                                <button
                                    key={srv}
                                    type="button"
                                    onClick={() => {
                                        setServicio(srv);
                                        aplicarFiltros(periodoId, sectorId, srv);
                                    }}
                                    className={`rounded-lg py-2 text-xs font-bold transition ${
                                        servicio === srv
                                            ? 'bg-emerald-600 text-white shadow-sm'
                                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                                    }`}
                                >
                                    {srv}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>

                {/* Tabla de recibos del lote */}
                <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                    <div className="overflow-x-auto">
                        <table className="min-w-full divide-y divide-slate-200 text-sm">
                            <thead className="bg-slate-50 text-xs uppercase text-slate-600">
                                <tr>
                                    <th className="px-4 py-3 text-left">N.º Recibo</th>
                                    <th className="px-4 py-3 text-left">Puesto</th>
                                    <th className="px-4 py-3 text-left">Socio</th>
                                    <th className="px-4 py-3 text-right">Importe</th>
                                    <th className="px-4 py-3 text-center">Impreso</th>
                                    <th className="px-4 py-3 text-center">Estado</th>
                                    <th className="px-4 py-3 text-right">Acciones</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {recibos.length === 0 ? (
                                    <tr>
                                        <td colSpan="7" className="px-4 py-8 text-center text-slate-400">
                                            No hay recibos generados para este sector y servicio.
                                        </td>
                                    </tr>
                                ) : (
                                    recibos.map((r) => (
                                        <tr key={r.id} className="hover:bg-slate-50">
                                            <td className="whitespace-nowrap px-4 py-3 font-mono text-xs font-bold text-rose-700">
                                                {r.nro_recibo}
                                            </td>
                                            <td className="whitespace-nowrap px-4 py-3 font-bold text-slate-800">
                                                #{r.snapshot_puesto_numero}
                                            </td>
                                            <td className="px-4 py-3 text-slate-700">{r.snapshot_socio_nombre}</td>
                                            <td className="whitespace-nowrap px-4 py-3 text-right font-semibold">
                                                Bs. {Number(r.monto).toFixed(2)}
                                            </td>
                                            <td className="whitespace-nowrap px-4 py-3 text-center text-xs">
                                                {r.impreso ? (
                                                    <span className="rounded bg-blue-50 px-2 py-0.5 text-blue-700">Sí</span>
                                                ) : (
                                                    <span className="text-slate-400">No</span>
                                                )}
                                            </td>
                                            <td className="whitespace-nowrap px-4 py-3 text-center">
                                                <span
                                                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                                                        r.estado === 'PAGADO'
                                                            ? 'bg-emerald-100 text-emerald-800'
                                                            : r.estado === 'PENDIENTE'
                                                            ? 'bg-amber-100 text-amber-800'
                                                            : 'bg-rose-100 text-rose-800'
                                                    }`}
                                                >
                                                    {r.estado}
                                                </span>
                                            </td>
                                            <td className="whitespace-nowrap px-4 py-3 text-right">
                                                <div className="inline-flex items-center gap-1.5">
                                                    <a
                                                        href={route('cobranza.recibo.pdf', r.id)}
                                                        target="_blank"
                                                        rel="noreferrer"
                                                        title="Ver copia fiel PDF"
                                                        className="rounded p-1.5 text-sky-600 hover:bg-sky-50"
                                                    >
                                                        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                                                        </svg>
                                                    </a>
                                                    {r.estado !== 'ANULADO' && (
                                                        <button
                                                            type="button"
                                                            onClick={() => setReciboAnular(r)}
                                                            title="Anular recibo"
                                                            className="rounded p-1.5 text-rose-600 hover:bg-rose-50"
                                                        >
                                                            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                                            </svg>
                                                        </button>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            {/* Modal Generar Mes */}
            {modalGenerar && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
                    <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
                        <h3 className="text-base font-bold text-slate-900">Generar Recibos del Mes (Día 28)</h3>
                        <p className="mt-1 text-xs text-slate-500">
                            Se crearán recibos separados de Luz y Sitiaje para todos los puestos activos sin duplicar los existentes.
                        </p>
                        <form onSubmit={generarPeriodo} className="mt-4 space-y-4">
                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-xs font-medium text-slate-700">Año</label>
                                    <input
                                        type="number"
                                        value={formMes.data.anio}
                                        onChange={(e) => formMes.setData('anio', e.target.value)}
                                        className="mt-1 w-full rounded-lg border-slate-300 text-sm"
                                        required
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-medium text-slate-700">Mes (1-12)</label>
                                    <input
                                        type="number"
                                        min="1"
                                        max="12"
                                        value={formMes.data.mes}
                                        onChange={(e) => formMes.setData('mes', e.target.value)}
                                        className="mt-1 w-full rounded-lg border-slate-300 text-sm"
                                        required
                                    />
                                </div>
                            </div>
                            <div className="flex justify-end gap-2">
                                <button type="button" onClick={() => setModalGenerar(false)} className="rounded-lg border px-4 py-2 text-xs">
                                    Cancelar
                                </button>
                                <button type="submit" disabled={formMes.processing} className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white">
                                    Generar Lote
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Modal Pago Adelantado */}
            {modalAdelanto && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
                    <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
                        <h3 className="text-base font-bold text-slate-900">Generar Recibos por Adelantado</h3>
                        <p className="mt-1 text-xs text-slate-500">
                            Genera un recibo independiente por cada mes adelantado para respaldar al socio ante reclamos.
                        </p>
                        <form onSubmit={generarAdelanto} className="mt-4 space-y-4">
                            <div>
                                <label className="block text-xs font-medium text-slate-700">Puesto</label>
                                <select
                                    value={formAdelanto.data.puesto_id}
                                    onChange={(e) => formAdelanto.setData('puesto_id', e.target.value)}
                                    className="mt-1 w-full rounded-lg border-slate-300 text-sm"
                                    required
                                >
                                    <option value="">Seleccione puesto...</option>
                                    {puestos.map((p) => (
                                        <option key={p.id} value={p.id}>
                                            {p.sector?.nombre} #{p.numero_puesto} — {p.socio?.nombres} {p.socio?.apellidos}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div className="grid grid-cols-3 gap-2">
                                <div>
                                    <label className="block text-xs font-medium text-slate-700">Año Inicio</label>
                                    <input
                                        type="number"
                                        value={formAdelanto.data.anio_inicio}
                                        onChange={(e) => formAdelanto.setData('anio_inicio', e.target.value)}
                                        className="mt-1 w-full rounded-lg border-slate-300 text-sm"
                                        required
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-medium text-slate-700">Mes Inicio</label>
                                    <input
                                        type="number"
                                        min="1"
                                        max="12"
                                        value={formAdelanto.data.mes_inicio}
                                        onChange={(e) => formAdelanto.setData('mes_inicio', e.target.value)}
                                        className="mt-1 w-full rounded-lg border-slate-300 text-sm"
                                        required
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-medium text-slate-700">Meses</label>
                                    <input
                                        type="number"
                                        min="1"
                                        max="12"
                                        value={formAdelanto.data.cantidad_meses}
                                        onChange={(e) => formAdelanto.setData('cantidad_meses', e.target.value)}
                                        className="mt-1 w-full rounded-lg border-slate-300 text-sm"
                                        required
                                    />
                                </div>
                            </div>
                            <div className="flex justify-end gap-2">
                                <button type="button" onClick={() => setModalAdelanto(false)} className="rounded-lg border px-4 py-2 text-xs">
                                    Cancelar
                                </button>
                                <button type="submit" disabled={formAdelanto.processing} className="rounded-lg bg-sky-600 px-4 py-2 text-xs font-semibold text-white">
                                    Crear Recibos
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Modal Anular Recibo */}
            {reciboAnular && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
                    <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
                        <h3 className="text-base font-bold text-rose-700">
                            Anular Recibo N.º {reciboAnular.nro_recibo}
                        </h3>
                        <p className="mt-1 text-xs text-slate-500">
                            El correlativo quedará anulado en auditoría y podrás volver a emitir un recibo limpio para este puesto.
                        </p>
                        <form onSubmit={confirmarAnulacion} className="mt-4 space-y-4">
                            <div>
                                <label className="block text-xs font-medium text-slate-700">Motivo Obligatorio *</label>
                                <textarea
                                    rows="3"
                                    value={formAnular.data.motivo_anulacion}
                                    onChange={(e) => formAnular.setData('motivo_anulacion', e.target.value)}
                                    placeholder="Ej. Papel dañado al imprimir / Error en tarifa acordada..."
                                    className="mt-1 w-full rounded-lg border-slate-300 text-sm"
                                    required
                                />
                            </div>
                            <div className="flex justify-end gap-2">
                                <button type="button" onClick={() => setReciboAnular(null)} className="rounded-lg border px-4 py-2 text-xs">
                                    Cancelar
                                </button>
                                <button type="submit" disabled={formAnular.processing} className="rounded-lg bg-rose-600 px-4 py-2 text-xs font-semibold text-white">
                                    Confirmar Anulación
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </AuthenticatedLayout>
    );
}