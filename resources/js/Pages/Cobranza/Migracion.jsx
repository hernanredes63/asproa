import { useState } from 'react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, router, useForm, usePage } from '@inertiajs/react';

const MESES = [
    { num: 1, nombre: 'Enero' }, { num: 2, nombre: 'Febrero' }, { num: 3, nombre: 'Marzo' },
    { num: 4, nombre: 'Abril' }, { num: 5, nombre: 'Mayo' }, { num: 6, nombre: 'Junio' },
    { num: 7, nombre: 'Julio' }, { num: 8, nombre: 'Agosto' }, { num: 9, nombre: 'Septiembre' },
    { num: 10, nombre: 'Octubre' }, { num: 11, nombre: 'Noviembre' }, { num: 12, nombre: 'Diciembre' },
];

export default function Migracion({ migrados, sectores, puestos, filtros }) {
    const { configuracion } = usePage().props;
    const montoSitiajeBase = Number(configuracion?.monto_sitiaje_mensual || 30).toFixed(2);

    const [sectorFormulario, setSectorFormulario] = useState(sectores[0]?.id || '');
    const [sectorFiltro, setSectorFiltro] = useState(filtros.sector_id || '');
    const [buscar, setBuscar] = useState(filtros.buscar || '');
    const [visorFoto, setVisorFoto] = useState(null);
    const [inputKey, setInputKey] = useState(Date.now());

    const { data, setData, post, processing, errors } = useForm({
        puesto_id: '',
        servicio: 'LUZ',
        anio: new Date().getFullYear(),
        mes: new Date().getMonth() === 0 ? 12 : new Date().getMonth(),
        monto: '0.00',
        nro_recibo_fisico_antiguo: '',
        foto_respaldo: null,
    });

    const puestosDelSector = puestos.filter(
        (p) => !sectorFormulario || Number(p.sector_id) === Number(sectorFormulario)
    );

    const calcularMontoSugerido = (puestoId, servicio) => {
        if (servicio === 'SITIAJE') return montoSitiajeBase;
        const puesto = puestos.find((p) => Number(p.id) === Number(puestoId));
        return puesto ? Number(puesto.tarifa_luz_fija).toFixed(2) : '0.00';
    };

    const cambiarPuesto = (puestoId) => {
        setData((prev) => ({
            ...prev,
            puesto_id: puestoId,
            monto: calcularMontoSugerido(puestoId, prev.servicio),
        }));
    };

    const cambiarServicio = (servicio) => {
        setData((prev) => ({
            ...prev,
            servicio,
            monto: calcularMontoSugerido(prev.puesto_id, servicio),
        }));
    };

    const registrarDeuda = (e) => {
        e.preventDefault();
        post(route('cobranza.migracion.store'), {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => {
                setData((prev) => ({
                    ...prev,
                    nro_recibo_fisico_antiguo: '',
                    foto_respaldo: null,
                }));
                setInputKey(Date.now());
            },
        });
    };

    const filtrarTabla = (e) => {
        e.preventDefault();
        router.get(
            route('cobranza.migracion'),
            { sector_id: sectorFiltro, buscar },
            { preserveState: true, replace: true }
        );
    };

    const eliminarMigrado = (recibo) => {
        if (confirm(`¿Eliminar el saldo migrado ${recibo.nro_recibo} del puesto #${recibo.snapshot_puesto_numero}?`)) {
            router.delete(route('cobranza.migracion.destroy', recibo.id));
        }
    };

    return (
        <AuthenticatedLayout header="Migración de Talonarios Antiguos">
            <Head title="Migración de Talonarios - A.S.P.R.O.A." />

            <div className="space-y-6">
                {/* Formulario de carga rápida */}
                <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                    <h2 className="text-sm font-bold text-slate-900">
                        Registrar Deuda Arrastrada de Talonario Físico
                    </h2>
                    <p className="mt-0.5 text-xs text-slate-500">
                        Ingresa los meses pendientes que quedaron en el talonario manual. Quedarán listos para cobrarse en Rendición.
                    </p>

                    <form onSubmit={registrarDeuda} className="mt-4 space-y-4">
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                            <div>
                                <label className="block text-xs font-medium text-slate-700">1. Sector</label>
                                <select
                                    value={sectorFormulario}
                                    onChange={(e) => {
                                        setSectorFormulario(e.target.value);
                                        setData('puesto_id', '');
                                    }}
                                    className="mt-1 w-full rounded-lg border-slate-300 text-sm"
                                >
                                    <option value="">Todos los sectores</option>
                                    {sectores.map((s) => (
                                        <option key={s.id} value={s.id}>
                                            {s.orden_recorrido}. {s.nombre}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className="lg:col-span-2">
                                <label className="block text-xs font-medium text-slate-700">2. Puesto y Socio *</label>
                                <select
                                    value={data.puesto_id}
                                    onChange={(e) => cambiarPuesto(e.target.value)}
                                    className="mt-1 w-full rounded-lg border-slate-300 text-sm"
                                    required
                                >
                                    <option value="">Seleccione puesto...</option>
                                    {puestosDelSector.map((p) => (
                                        <option key={p.id} value={p.id}>
                                            #{p.numero_puesto} ({p.sector?.nombre}) — {p.socio?.apellidos}, {p.socio?.nombres}
                                        </option>
                                    ))}
                                </select>
                                {errors.puesto_id && <p className="mt-1 text-xs text-rose-600">{errors.puesto_id}</p>}
                            </div>

                            <div>
                                <label className="block text-xs font-medium text-slate-700">3. Servicio *</label>
                                <div className="mt-1 grid grid-cols-2 gap-2">
                                    {['LUZ', 'SITIAJE'].map((srv) => (
                                        <button
                                            key={srv}
                                            type="button"
                                            onClick={() => cambiarServicio(srv)}
                                            className={`rounded-lg py-2 text-xs font-bold transition ${
                                                data.servicio === srv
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

                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
                            <div>
                                <label className="block text-xs font-medium text-slate-700">Año Adeudado *</label>
                                <input
                                    type="number"
                                    min="2020"
                                    max="2100"
                                    value={data.anio}
                                    onChange={(e) => setData('anio', e.target.value)}
                                    className="mt-1 w-full rounded-lg border-slate-300 text-sm"
                                    required
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-medium text-slate-700">Mes Adeudado *</label>
                                <select
                                    value={data.mes}
                                    onChange={(e) => setData('mes', e.target.value)}
                                    className="mt-1 w-full rounded-lg border-slate-300 text-sm"
                                    required
                                >
                                    {MESES.map((m) => (
                                        <option key={m.num} value={m.num}>
                                            {m.nombre}
                                        </option>
                                    ))}
                                </select>
                                {errors.mes && <p className="mt-1 text-xs text-rose-600">{errors.mes}</p>}
                            </div>

                            <div>
                                <label className="block text-xs font-medium text-slate-700">Monto (Bs.) *</label>
                                <input
                                    type="number"
                                    step="0.01"
                                    min="0.50"
                                    value={data.monto}
                                    onChange={(e) => setData('monto', e.target.value)}
                                    className="mt-1 w-full rounded-lg border-slate-300 text-sm font-semibold"
                                    required
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-medium text-slate-700">N.º Recibo Físico</label>
                                <input
                                    type="text"
                                    value={data.nro_recibo_fisico_antiguo}
                                    onChange={(e) => setData('nro_recibo_fisico_antiguo', e.target.value)}
                                    placeholder="Ej. 004512"
                                    className="mt-1 w-full rounded-lg border-slate-300 font-mono text-sm"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-medium text-slate-700">Foto Talonario</label>
                                <input
                                    key={inputKey}
                                    type="file"
                                    accept="image/*"
                                    onChange={(e) => setData('foto_respaldo', e.target.files[0])}
                                    className="mt-1 block w-full text-xs text-slate-600 file:mr-2 file:rounded file:border-0 file:bg-slate-800 file:px-2.5 file:py-1.5 file:text-xs file:font-semibold file:text-white hover:file:bg-slate-700"
                                />
                            </div>
                        </div>

                        <div className="flex justify-end">
                            <button
                                type="submit"
                                disabled={processing}
                                className="rounded-lg bg-emerald-600 px-5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-50"
                            >
                                {processing ? 'Registrando...' : '+ Registrar Deuda Migrada'}
                            </button>
                        </div>
                    </form>
                </div>

                {/* Filtros y tabla de deudas migradas */}
                <div className="space-y-3">
                    <div className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center">
                        <form onSubmit={filtrarTabla} className="flex flex-1 flex-wrap gap-2">
                            <select
                                value={sectorFiltro}
                                onChange={(e) => setSectorFiltro(e.target.value)}
                                className="rounded-lg border-slate-300 text-sm"
                            >
                                <option value="">Todos los sectores</option>
                                {sectores.map((s) => (
                                    <option key={s.id} value={s.id}>
                                        {s.nombre}
                                    </option>
                                ))}
                            </select>
                            <input
                                type="text"
                                value={buscar}
                                onChange={(e) => setBuscar(e.target.value)}
                                placeholder="Socio, N.º puesto o recibo físico..."
                                className="w-full rounded-lg border-slate-300 text-sm sm:w-72"
                            />
                            <button
                                type="submit"
                                className="rounded-lg bg-slate-800 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-700"
                            >
                                Filtrar
                            </button>
                        </form>
                        <span className="text-xs text-slate-500">
                            Total registros migrados: <strong>{migrados.total}</strong>
                        </span>
                    </div>

                    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                        <div className="overflow-x-auto">
                            <table className="min-w-full divide-y divide-slate-200 text-sm">
                                <thead className="bg-slate-50 text-xs uppercase text-slate-600">
                                    <tr>
                                        <th className="px-4 py-3 text-left">Cód. Sistema / Físico</th>
                                        <th className="px-4 py-3 text-left">Sector / Puesto</th>
                                        <th className="px-4 py-3 text-left">Socio</th>
                                        <th className="px-4 py-3 text-left">Periodo / Servicio</th>
                                        <th className="px-4 py-3 text-right">Monto</th>
                                        <th className="px-4 py-3 text-center">Estado</th>
                                        <th className="px-4 py-3 text-right">Acciones</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {migrados.data.length === 0 ? (
                                        <tr>
                                            <td colSpan="7" className="px-4 py-8 text-center text-slate-400">
                                                Aún no hay deudas históricas migradas.
                                            </td>
                                        </tr>
                                    ) : (
                                        migrados.data.map((r) => (
                                            <tr key={r.id} className="hover:bg-slate-50">
                                                <td className="whitespace-nowrap px-4 py-3">
                                                    <div className="font-mono text-xs font-bold text-slate-800">{r.nro_recibo}</div>
                                                    {r.nro_recibo_fisico_antiguo && (
                                                        <div className="font-mono text-[11px] text-slate-500">
                                                            Talón: #{r.nro_recibo_fisico_antiguo}
                                                        </div>
                                                    )}
                                                </td>
                                                <td className="whitespace-nowrap px-4 py-3">
                                                    <span className="font-medium text-slate-700">{r.snapshot_sector_nombre}</span>{' '}
                                                    <span className="font-bold text-slate-900">#{r.snapshot_puesto_numero}</span>
                                                </td>
                                                <td className="px-4 py-3 text-slate-700">{r.snapshot_socio_nombre}</td>
                                                <td className="whitespace-nowrap px-4 py-3 text-xs">
                                                    <span className="font-semibold text-slate-800">
                                                        {String(r.periodo?.mes).padStart(2, '0')}/{r.periodo?.anio}
                                                    </span>{' '}
                                                    <span
                                                        className={`ml-1 rounded px-1.5 py-0.5 text-[10px] font-bold ${
                                                            r.servicio === 'LUZ'
                                                                ? 'bg-amber-100 text-amber-800'
                                                                : 'bg-blue-100 text-blue-800'
                                                        }`}
                                                    >
                                                        {r.servicio}
                                                    </span>
                                                </td>
                                                <td className="whitespace-nowrap px-4 py-3 text-right font-semibold">
                                                    Bs. {Number(r.monto).toFixed(2)}
                                                </td>
                                                <td className="whitespace-nowrap px-4 py-3 text-center">
                                                    <span
                                                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                                                            r.estado === 'PAGADO'
                                                                ? 'bg-emerald-100 text-emerald-800'
                                                                : 'bg-amber-100 text-amber-800'
                                                        }`}
                                                    >
                                                        {r.estado}
                                                    </span>
                                                </td>
                                                <td className="whitespace-nowrap px-4 py-3 text-right">
                                                    <div className="inline-flex items-center gap-1.5">
                                                        {r.foto_respaldo_antiguo_path && (
                                                            <button
                                                                type="button"
                                                                onClick={() => setVisorFoto(r)}
                                                                title="Ver foto del talonario físico"
                                                                className="rounded p-1.5 text-sky-600 hover:bg-sky-50"
                                                            >
                                                                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                                                                </svg>
                                                            </button>
                                                        )}
                                                        {r.estado === 'PENDIENTE' && (
                                                            <button
                                                                type="button"
                                                                onClick={() => eliminarMigrado(r)}
                                                                title="Eliminar registro migrado"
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
            </div>

            {/* Modal Visor de Foto del Talonario Antiguo */}
            {visorFoto && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/75 p-4">
                    <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl bg-white p-6 shadow-xl">
                        <div className="flex items-center justify-between border-b pb-3">
                            <div>
                                <h3 className="text-base font-bold text-slate-900">
                                    Respaldo Talonario Físico — {visorFoto.nro_recibo}
                                </h3>
                                <p className="text-xs text-slate-500">
                                    Puesto #{visorFoto.snapshot_puesto_numero} ({visorFoto.snapshot_sector_nombre}) •{' '}
                                    {visorFoto.nro_recibo_fisico_antiguo ? `Talón #${visorFoto.nro_recibo_fisico_antiguo}` : 'Sin número físico'}
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setVisorFoto(null)}
                                className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-200"
                            >
                                Cerrar
                            </button>
                        </div>

                        <div className="mt-4">
                            <img
                                src={route('cobranza.migracion.respaldo', visorFoto.id)}
                                alt="Foto talonario antiguo"
                                className="mx-auto max-h-[65vh] rounded border object-contain"
                            />
                        </div>
                    </div>
                </div>
            )}
        </AuthenticatedLayout>
    );
}