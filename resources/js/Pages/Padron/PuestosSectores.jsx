import { useState } from 'react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, router, useForm } from '@inertiajs/react';

export default function PuestosSectores({ puestos, sectores, socios, filtros }) {
    const [tab, setTab] = useState('puestos');
    const [sectorFiltro, setSectorFiltro] = useState(filtros.sector_id || '');
    const [buscar, setBuscar] = useState(filtros.buscar || '');

    // Modal Puesto
    const [modalPuesto, setModalPuesto] = useState(false);
    const [puestoEdit, setPuestoEdit] = useState(null);
    const formPuesto = useForm({
        numero_puesto: '',
        sector_id: sectores[0]?.id || '',
        socio_id: '',
        estado: 'ACTIVO',
        tarifa_luz_fija: '20.00',
        servicio_sitiaje_activo: true,
        servicio_luz_activo: true,
        observaciones: '',
    });

    // Modal Sector
    const [modalSector, setModalSector] = useState(false);
    const [sectorEdit, setSectorEdit] = useState(null);
    const formSector = useForm({
        nombre: '',
        descripcion: '',
        orden_recorrido: sectores.length + 1,
        activo: true,
    });

    const filtrarPuestos = (e) => {
        e.preventDefault();
        router.get(route('puestos.index'), { sector_id: sectorFiltro, buscar }, { preserveState: true, replace: true });
    };

    const abrirNuevoPuesto = () => {
        setPuestoEdit(null);
        formPuesto.clearErrors();
        formPuesto.reset();
        formPuesto.setData('sector_id', sectores[0]?.id || '');
        setModalPuesto(true);
    };

    const abrirEditarPuesto = (p) => {
        setPuestoEdit(p);
        formPuesto.clearErrors();
        formPuesto.setData({
            numero_puesto: p.numero_puesto,
            sector_id: p.sector_id,
            socio_id: p.socio_id,
            estado: p.estado,
            tarifa_luz_fija: p.tarifa_luz_fija,
            servicio_sitiaje_activo: Boolean(p.servicio_sitiaje_activo),
            servicio_luz_activo: Boolean(p.servicio_luz_activo),
            observaciones: p.observaciones || '',
        });
        setModalPuesto(true);
    };

    const guardarPuesto = (e) => {
        e.preventDefault();
        if (puestoEdit) {
            formPuesto.put(route('puestos.update', puestoEdit.id), {
                onSuccess: () => setModalPuesto(false),
            });
        } else {
            formPuesto.post(route('puestos.store'), {
                onSuccess: () => setModalPuesto(false),
            });
        }
    };

    const abrirNuevoSector = () => {
        setSectorEdit(null);
        formSector.clearErrors();
        formSector.setData({
            nombre: '',
            descripcion: '',
            orden_recorrido: sectores.length + 1,
            activo: true,
        });
        setModalSector(true);
    };

    const abrirEditarSector = (s) => {
        setSectorEdit(s);
        formSector.clearErrors();
        formSector.setData({
            nombre: s.nombre,
            descripcion: s.descripcion || '',
            orden_recorrido: s.orden_recorrido,
            activo: Boolean(s.activo),
        });
        setModalSector(true);
    };

    const guardarSector = (e) => {
        e.preventDefault();
        if (sectorEdit) {
            formSector.put(route('sectores.update', sectorEdit.id), {
                onSuccess: () => setModalSector(false),
            });
        } else {
            formSector.post(route('sectores.store'), {
                onSuccess: () => setModalSector(false),
            });
        }
    };

    return (
        <AuthenticatedLayout header="Puestos y Sectores del Mercado">
            <Head title="Puestos y Sectores - A.S.P.R.O.A." />

            <div className="space-y-4">
                {/* Selector de pestañas */}
                <div className="flex gap-2 border-b border-slate-200">
                    <button
                        type="button"
                        onClick={() => setTab('puestos')}
                        className={`border-b-2 px-4 py-2 text-sm font-semibold transition ${
                            tab === 'puestos'
                                ? 'border-emerald-600 text-emerald-700'
                                : 'border-transparent text-slate-500 hover:text-slate-700'
                        }`}
                    >
                        Puestos ({puestos.total})
                    </button>
                    <button
                        type="button"
                        onClick={() => setTab('sectores')}
                        className={`border-b-2 px-4 py-2 text-sm font-semibold transition ${
                            tab === 'sectores'
                                ? 'border-emerald-600 text-emerald-700'
                                : 'border-transparent text-slate-500 hover:text-slate-700'
                        }`}
                    >
                        Sectores ({sectores.length})
                    </button>
                </div>

                {tab === 'puestos' ? (
                    <>
                        <div className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center">
                            <form onSubmit={filtrarPuestos} className="flex flex-1 flex-wrap gap-2">
                                <select
                                    value={sectorFiltro}
                                    onChange={(e) => setSectorFiltro(e.target.value)}
                                    className="rounded-lg border-slate-300 text-sm"
                                >
                                    <option value="">Todos los sectores</option>
                                    {sectores.map((s) => (
                                        <option key={s.id} value={s.id}>
                                            {s.orden_recorrido}. {s.nombre} ({s.puestos_count})
                                        </option>
                                    ))}
                                </select>
                                <input
                                    type="text"
                                    value={buscar}
                                    onChange={(e) => setBuscar(e.target.value)}
                                    placeholder="N.º puesto, socio o CI..."
                                    className="w-full rounded-lg border-slate-300 text-sm sm:w-64"
                                />
                                <button
                                    type="submit"
                                    className="rounded-lg bg-slate-800 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-700"
                                >
                                    Filtrar
                                </button>
                            </form>

                            <button
                                type="button"
                                onClick={abrirNuevoPuesto}
                                className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                            >
                                + Asignar Puesto
                            </button>
                        </div>

                        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                            <div className="overflow-x-auto">
                                <table className="min-w-full divide-y divide-slate-200 text-sm">
                                    <thead className="bg-slate-50 text-xs uppercase text-slate-600">
                                        <tr>
                                            <th className="px-4 py-3 text-left">Sector</th>
                                            <th className="px-4 py-3 text-left">N.º Puesto</th>
                                            <th className="px-4 py-3 text-left">Titular</th>
                                            <th className="px-4 py-3 text-right">Luz Pactada</th>
                                            <th className="px-4 py-3 text-center">Estado</th>
                                            <th className="px-4 py-3 text-right">Acciones</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                        {puestos.data.length === 0 ? (
                                            <tr>
                                                <td colSpan="6" className="px-4 py-8 text-center text-slate-400">
                                                    No hay puestos registrados.
                                                </td>
                                            </tr>
                                        ) : (
                                            puestos.data.map((p) => (
                                                <tr key={p.id} className="hover:bg-slate-50">
                                                    <td className="whitespace-nowrap px-4 py-3 font-medium text-slate-800">
                                                        {p.sector?.nombre}
                                                    </td>
                                                    <td className="whitespace-nowrap px-4 py-3 font-mono font-bold text-slate-900">
                                                        #{p.numero_puesto}
                                                    </td>
                                                    <td className="px-4 py-3 text-slate-700">
                                                        {p.socio?.apellidos}, {p.socio?.nombres}{' '}
                                                        <span className="text-xs text-slate-400">({p.socio?.ci})</span>
                                                    </td>
                                                    <td className="whitespace-nowrap px-4 py-3 text-right font-semibold text-slate-800">
                                                        Bs. {Number(p.tarifa_luz_fija).toFixed(2)}
                                                    </td>
                                                    <td className="whitespace-nowrap px-4 py-3 text-center">
                                                        <span
                                                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                                                                p.estado === 'ACTIVO'
                                                                    ? 'bg-emerald-100 text-emerald-800'
                                                                    : p.estado === 'CERRADO_TEMPORAL'
                                                                    ? 'bg-amber-100 text-amber-800'
                                                                    : 'bg-rose-100 text-rose-800'
                                                            }`}
                                                        >
                                                            {p.estado}
                                                        </span>
                                                    </td>
                                                    <td className="whitespace-nowrap px-4 py-3 text-right">
                                                        <div className="inline-flex items-center gap-1.5">
                                                            <button
                                                                type="button"
                                                                onClick={() => abrirEditarPuesto(p)}
                                                                title="Editar puesto"
                                                                className="rounded p-1.5 text-amber-600 hover:bg-amber-50"
                                                            >
                                                                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                                                                </svg>
                                                            </button>
                                                            <button
                                                                type="button"
                                                                onClick={() => {
                                                                    if (confirm(`¿Eliminar el puesto #${p.numero_puesto}?`)) {
                                                                        router.delete(route('puestos.destroy', p.id));
                                                                    }
                                                                }}
                                                                title="Eliminar puesto"
                                                                className="rounded p-1.5 text-rose-600 hover:bg-rose-50"
                                                            >
                                                                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                                                </svg>
                                                            </button>
                                                        </div>
                                                    </td>
                                                </tr>
                                            ))
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </>
                ) : (
                    <>
                        <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                            <p className="text-xs text-slate-600">
                                Registra aquí los 18 a 20 sectores (ej. <strong>Punata, Playa</strong>) con su número de orden para imprimir los lotes según la ruta de cobro.
                            </p>
                            <button
                                type="button"
                                onClick={abrirNuevoSector}
                                className="shrink-0 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                            >
                                + Nuevo Sector
                            </button>
                        </div>

                        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                            <table className="min-w-full divide-y divide-slate-200 text-sm">
                                <thead className="bg-slate-50 text-xs uppercase text-slate-600">
                                    <tr>
                                        <th className="px-4 py-3 text-center">Orden Ruta</th>
                                        <th className="px-4 py-3 text-left">Nombre del Sector</th>
                                        <th className="px-4 py-3 text-left">Descripción</th>
                                        <th className="px-4 py-3 text-center">Puestos</th>
                                        <th className="px-4 py-3 text-right">Acciones</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {sectores.map((s) => (
                                        <tr key={s.id} className="hover:bg-slate-50">
                                            <td className="px-4 py-3 text-center font-mono font-bold text-slate-700">
                                                {s.orden_recorrido}
                                            </td>
                                            <td className="px-4 py-3 font-semibold text-slate-900">{s.nombre}</td>
                                            <td className="px-4 py-3 text-xs text-slate-500">{s.descripcion || '—'}</td>
                                            <td className="px-4 py-3 text-center">
                                                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                                                    {s.puestos_count}
                                                </span>
                                            </td>
                                            <td className="px-4 py-3 text-right">
                                                <div className="inline-flex items-center gap-1.5">
                                                    <button
                                                        type="button"
                                                        onClick={() => abrirEditarSector(s)}
                                                        title="Editar sector"
                                                        className="rounded p-1.5 text-amber-600 hover:bg-amber-50"
                                                    >
                                                        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                                                        </svg>
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            if (confirm(`¿Eliminar el sector ${s.nombre}?`)) {
                                                                router.delete(route('sectores.destroy', s.id));
                                                            }
                                                        }}
                                                        title="Eliminar sector"
                                                        className="rounded p-1.5 text-rose-600 hover:bg-rose-50"
                                                    >
                                                        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                                        </svg>
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </>
                )}
            </div>

            {/* Modal Puesto */}
            {modalPuesto && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
                    <div className="w-full max-w-lg rounded-xl bg-white p-6 shadow-xl">
                        <h3 className="text-base font-bold text-slate-900">
                            {puestoEdit ? 'Editar Puesto' : 'Asignar Nuevo Puesto'}
                        </h3>
                        <form onSubmit={guardarPuesto} className="mt-4 space-y-4">
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-xs font-medium text-slate-700">Sector *</label>
                                    <select
                                        value={formPuesto.data.sector_id}
                                        onChange={(e) => formPuesto.setData('sector_id', e.target.value)}
                                        className="mt-1 w-full rounded-lg border-slate-300 text-sm"
                                        required
                                    >
                                        {sectores.map((s) => (
                                            <option key={s.id} value={s.id}>
                                                {s.nombre}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-xs font-medium text-slate-700">N.º de Puesto *</label>
                                    <input
                                        type="text"
                                        value={formPuesto.data.numero_puesto}
                                        onChange={(e) => formPuesto.setData('numero_puesto', e.target.value)}
                                        placeholder="Ej. 025"
                                        className="mt-1 w-full rounded-lg border-slate-300 text-sm"
                                        required
                                    />
                                    {formPuesto.errors.numero_puesto && (
                                        <p className="mt-1 text-xs text-rose-600">{formPuesto.errors.numero_puesto}</p>
                                    )}
                                </div>
                            </div>

                            <div>
                                <label className="block text-xs font-medium text-slate-700">Socio Titular *</label>
                                <select
                                    value={formPuesto.data.socio_id}
                                    onChange={(e) => formPuesto.setData('socio_id', e.target.value)}
                                    className="mt-1 w-full rounded-lg border-slate-300 text-sm"
                                    required
                                >
                                    <option value="">Seleccione un socio...</option>
                                    {socios.map((so) => (
                                        <option key={so.id} value={so.id}>
                                            {so.apellidos}, {so.nombres} — CI: {so.ci}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-xs font-medium text-slate-700">Tarifa Luz Fija (Bs.) *</label>
                                    <input
                                        type="number"
                                        step="0.01"
                                        min="0"
                                        value={formPuesto.data.tarifa_luz_fija}
                                        onChange={(e) => formPuesto.setData('tarifa_luz_fija', e.target.value)}
                                        className="mt-1 w-full rounded-lg border-slate-300 text-sm"
                                        required
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-medium text-slate-700">Estado del Puesto</label>
                                    <select
                                        value={formPuesto.data.estado}
                                        onChange={(e) => formPuesto.setData('estado', e.target.value)}
                                        className="mt-1 w-full rounded-lg border-slate-300 text-sm"
                                    >
                                        <option value="ACTIVO">ACTIVO</option>
                                        <option value="CERRADO_TEMPORAL">CERRADO TEMPORAL</option>
                                        <option value="SUSPENDIDO">SUSPENDIDO</option>
                                    </select>
                                </div>
                            </div>

                            <div className="flex justify-end gap-2 pt-2">
                                <button
                                    type="button"
                                    onClick={() => setModalPuesto(false)}
                                    className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-medium text-slate-700"
                                >
                                    Cancelar
                                </button>
                                <button
                                    type="submit"
                                    disabled={formPuesto.processing}
                                    className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                                >
                                    Guardar Puesto
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Modal Sector */}
            {modalSector && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
                    <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
                        <h3 className="text-base font-bold text-slate-900">
                            {sectorEdit ? 'Editar Sector' : 'Nuevo Sector'}
                        </h3>
                        <form onSubmit={guardarSector} className="mt-4 space-y-4">
                            <div>
                                <label className="block text-xs font-medium text-slate-700">Nombre del Sector *</label>
                                <input
                                    type="text"
                                    value={formSector.data.nombre}
                                    onChange={(e) => formSector.setData('nombre', e.target.value)}
                                    placeholder="Ej. Punata, Playa..."
                                    className="mt-1 w-full rounded-lg border-slate-300 text-sm"
                                    required
                                />
                                {formSector.errors.nombre && (
                                    <p className="mt-1 text-xs text-rose-600">{formSector.errors.nombre}</p>
                                )}
                            </div>
                            <div>
                                <label className="block text-xs font-medium text-slate-700">Orden de Recorrido *</label>
                                <input
                                    type="number"
                                    min="1"
                                    value={formSector.data.orden_recorrido}
                                    onChange={(e) => formSector.setData('orden_recorrido', e.target.value)}
                                    className="mt-1 w-full rounded-lg border-slate-300 text-sm"
                                    required
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-medium text-slate-700">Descripción / Ubicación</label>
                                <input
                                    type="text"
                                    value={formSector.data.descripcion}
                                    onChange={(e) => formSector.setData('descripcion', e.target.value)}
                                    className="mt-1 w-full rounded-lg border-slate-300 text-sm"
                                />
                            </div>
                            <div className="flex justify-end gap-2 pt-2">
                                <button
                                    type="button"
                                    onClick={() => setModalSector(false)}
                                    className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-medium text-slate-700"
                                >
                                    Cancelar
                                </button>
                                <button
                                    type="submit"
                                    disabled={formSector.processing}
                                    className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                                >
                                    Guardar Sector
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </AuthenticatedLayout>
    );
}