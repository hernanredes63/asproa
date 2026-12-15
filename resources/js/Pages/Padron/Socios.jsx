import { useState } from 'react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, Link, router } from '@inertiajs/react';

const EXPEDIDOS = ['SC', 'CB', 'LP', 'OR', 'PT', 'TJ', 'CH', 'BE', 'PD', 'EX'];

const esCiTemporal = (ci) => {
    if (!ci) return true;
    const upper = String(ci).toUpperCase();
    return upper.startsWith('S/CI-') || upper.startsWith('SIN CARNET');
};

export default function Socios({
    modoVista,
    sectores,
    sectorActual,
    sinPuestoCount,
    socios,
    filtros,
}) {
    const [buscar, setBuscar] = useState(filtros.buscar || '');
    const [estado, setEstado] = useState(filtros.estado || '');
    const [modalAbierto, setModalAbierto] = useState(false);
    const [editando, setEditando] = useState(null);
    const [guardando, setGuardando] = useState(false);
    const [errors, setErrors] = useState({});

    const [form, setForm] = useState({
        ci: '',
        ci_expedido: 'SC',
        nombres: '',
        apellidos: '',
        telefono: '',
        direccion: '',
        fecha_ingreso: '',
        estado: 'ACTIVO',
        observaciones: '',
        puesto_sector_id: '',
        numero_puesto: '',
        tarifa_luz_fija: '0',
        ci_archivos: [],
    });

    const entrarASector = (sectorId) => {
        setBuscar('');
        setEstado('');
        router.get(route('socios.index'), { sector_id: sectorId }, { preserveState: false });
    };

    const volverACarpetas = () => {
        setBuscar('');
        setEstado('');
        router.get(route('socios.index'), {}, { preserveState: false });
    };

    const ejecutarFiltro = (e) => {
        e.preventDefault();
        const params = {};
        if (filtros.sector_id) params.sector_id = filtros.sector_id;
        if (buscar.trim() !== '') params.buscar = buscar.trim();
        if (estado !== '') params.estado = estado;

        router.get(route('socios.index'), params, { preserveState: true, replace: true });
    };

    const abrirNuevo = () => {
        setEditando(null);
        setErrors({});
        setForm({
            ci: '',
            ci_expedido: 'SC',
            nombres: '',
            apellidos: '',
            telefono: '',
            direccion: '',
            fecha_ingreso: '',
            estado: 'ACTIVO',
            observaciones: '',
            puesto_sector_id: sectorActual ? String(sectorActual.id) : (sectores[0] ? String(sectores[0].id) : ''),
            numero_puesto: '',
            tarifa_luz_fija: '0',
            ci_archivos: [],
        });
        setModalAbierto(true);
    };

    const abrirEditar = (socio) => {
        setEditando(socio);
        setErrors({});
        setForm({
            ci: esCiTemporal(socio.ci) ? '' : (socio.ci || ''),
            ci_expedido: socio.ci_expedido || 'SC',
            nombres: socio.nombres || '',
            apellidos: socio.apellidos || '',
            telefono: socio.telefono || '',
            direccion: socio.direccion || '',
            fecha_ingreso: socio.fecha_ingreso ? String(socio.fecha_ingreso).slice(0, 10) : '',
            estado: socio.estado || 'ACTIVO',
            observaciones: socio.observaciones || '',
            puesto_sector_id: '',
            numero_puesto: '',
            tarifa_luz_fija: '0',
            ci_archivos: [],
        });
        setModalAbierto(true);
    };

    const guardarSocio = (e) => {
        e.preventDefault();
        setGuardando(true);
        setErrors({});

        const payload = new FormData();
        payload.append('ci', form.ci);
        payload.append('ci_expedido', form.ci_expedido || '');
        payload.append('nombres', form.nombres);
        payload.append('apellidos', form.apellidos);
        payload.append('telefono', form.telefono || '');
        payload.append('direccion', form.direccion || '');
        payload.append('fecha_ingreso', form.fecha_ingreso || '');
        payload.append('estado', form.estado);
        payload.append('observaciones', form.observaciones || '');

        if (!editando && form.numero_puesto.trim() !== '') {
            payload.append('puesto_sector_id', form.puesto_sector_id);
            payload.append('numero_puesto', form.numero_puesto.trim());
            payload.append('tarifa_luz_fija', form.tarifa_luz_fija || '0');
        }

        if (form.ci_archivos && form.ci_archivos.length > 0) {
            Array.from(form.ci_archivos).forEach((file) => {
                payload.append('ci_archivos[]', file);
            });
        }

        if (editando) {
            payload.append('_method', 'put');
            router.post(route('socios.update', editando.id), payload, {
                forceFormData: true,
                onSuccess: () => {
                    setModalAbierto(false);
                    setGuardando(false);
                },
                onError: (errs) => {
                    setErrors(errs);
                    setGuardando(false);
                },
            });
        } else {
            router.post(route('socios.store'), payload, {
                forceFormData: true,
                onSuccess: () => {
                    setModalAbierto(false);
                    setGuardando(false);
                },
                onError: (errs) => {
                    setErrors(errs);
                    setGuardando(false);
                },
            });
        }
    };

    const eliminarSocio = (socio) => {
        if (confirm(`¿Dar de baja a ${socio.apellidos}, ${socio.nombres}?`)) {
            router.delete(route('socios.destroy', socio.id));
        }
    };

    return (
        <AuthenticatedLayout header="Padrón de Socios y Cédulas de Identidad">
            <Head title="Socios por Sector - A.S.P.R.O.A." />

            <div className="space-y-5">
                {/* MODO 1: PANTALLA INICIAL DE CARPETAS POR SECTOR */}
                {modoVista === 'carpetas' && (
                    <>
                        {/* Buscador global y alta rápida */}
                        <div className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center">
                            <form onSubmit={ejecutarFiltro} className="flex flex-1 flex-wrap gap-2">
                                <input
                                    type="text"
                                    value={buscar}
                                    onChange={(e) => setBuscar(e.target.value)}
                                    placeholder="Búsqueda global: apellido, nombre, CI o N.° puesto..."
                                    className="w-full rounded-lg border-slate-300 text-sm sm:w-96"
                                />
                                <button
                                    type="submit"
                                    className="rounded-lg bg-slate-800 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-700"
                                >
                                    Buscar en Todo el Padrón
                                </button>
                            </form>

                            <button
                                type="button"
                                onClick={abrirNuevo}
                                className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-emerald-700"
                            >
                                + Nuevo Socio
                            </button>
                        </div>

                        {/* Encabezado explicativo */}
                        <div className="flex items-center justify-between px-1">
                            <div>
                                <h2 className="text-sm font-bold uppercase tracking-wide text-slate-700">
                                    Seleccione un Sector para ver o cargar sus Socios
                                </h2>
                                <p className="text-xs text-slate-500">
                                    Dentro de cada sector los socios se ordenan correlativamente por su número de puesto.
                                </p>
                            </div>
                        </div>

                        {/* Cuadrícula de carpetas de sectores */}
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                            {sectores.map((sec) => (
                                <button
                                    key={sec.id}
                                    type="button"
                                    onClick={() => entrarASector(sec.id)}
                                    className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 text-left shadow-sm transition hover:border-emerald-500 hover:shadow-md"
                                >
                                    <div>
                                        <div className="flex items-start justify-between gap-2">
                                            <div className="flex items-center gap-3">
                                                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600 group-hover:bg-emerald-600 group-hover:text-white">
                                                    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" />
                                                    </svg>
                                                </div>
                                                <div>
                                                    <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                                                        Sector #{sec.orden_recorrido}
                                                    </span>
                                                    <h3 className="text-base font-bold text-slate-900 group-hover:text-emerald-700">
                                                        {sec.nombre}
                                                    </h3>
                                                </div>
                                            </div>
                                            <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-700">
                                                {sec.socios_count} {sec.socios_count === 1 ? 'socio' : 'socios'}
                                            </span>
                                        </div>

                                        {sec.descripcion && (
                                            <p className="mt-2 line-clamp-2 text-xs text-slate-500">
                                                {sec.descripcion}
                                            </p>
                                        )}
                                    </div>

                                    <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs">
                                        <span className="font-medium text-slate-600">
                                            {sec.puestos_count} {sec.puestos_count === 1 ? 'puesto' : 'puestos'}
                                        </span>
                                        {sec.pendientes_ci_count > 0 ? (
                                            <span className="rounded bg-amber-50 px-2 py-0.5 font-medium text-amber-700">
                                                {sec.pendientes_ci_count} sin CI / copia
                                            </span>
                                        ) : (
                                            <span className="font-medium text-emerald-600">
                                                Documentación al día
                                            </span>
                                        )}
                                    </div>
                                </button>
                            ))}

                            {/* Carpeta especial: Socios sin puesto asignado */}
                            <button
                                type="button"
                                onClick={() => entrarASector('sin_puesto')}
                                className="group flex flex-col justify-between rounded-xl border border-dashed border-slate-300 bg-slate-50/70 p-5 text-left transition hover:border-slate-500 hover:bg-white"
                            >
                                <div>
                                    <div className="flex items-start justify-between gap-2">
                                        <div className="flex items-center gap-3">
                                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-slate-200 text-slate-600 group-hover:bg-slate-700 group-hover:text-white">
                                                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
                                                </svg>
                                            </div>
                                            <div>
                                                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                                                    Archivo General
                                                </span>
                                                <h3 className="text-base font-bold text-slate-800">
                                                    Sin Puesto Asignado
                                                </h3>
                                            </div>
                                        </div>
                                        <span className="rounded-full bg-slate-200 px-2.5 py-1 text-xs font-bold text-slate-700">
                                            {sinPuestoCount}
                                        </span>
                                    </div>
                                    <p className="mt-2 text-xs text-slate-500">
                                        Socios registrados sin puesto vigente o que realizaron traspaso total.
                                    </p>
                                </div>
                                <div className="mt-4 border-t border-slate-200/70 pt-3 text-xs font-medium text-slate-500">
                                    Ver listado sin puesto →
                                </div>
                            </button>
                        </div>
                    </>
                )}

                {/* MODO 2: DENTRO DE UN SECTOR ELEGIDO / SIN PUESTO / BÚSQUEDA GLOBAL */}
                {modoVista !== 'carpetas' && (
                    <>
                        {/* Cabecera de navegación del sector */}
                        <div className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm lg:flex-row lg:items-center">
                            <div className="flex flex-wrap items-center gap-3">
                                <button
                                    type="button"
                                    onClick={volverACarpetas}
                                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                                >
                                    ← Todos los Sectores
                                </button>

                                <div>
                                    {modoVista === 'sector' && sectorActual && (
                                        <div className="flex items-center gap-2">
                                            <span className="rounded-md bg-emerald-600 px-2.5 py-1 text-xs font-bold uppercase text-white">
                                                Sector: {sectorActual.nombre}
                                            </span>
                                            <span className="text-xs font-medium text-slate-500">
                                                ({socios?.total || 0} {socios?.total === 1 ? 'socio' : 'socios'} en este sector)
                                            </span>
                                        </div>
                                    )}
                                    {modoVista === 'sin_puesto' && (
                                        <span className="rounded-md bg-slate-700 px-2.5 py-1 text-xs font-bold uppercase text-white">
                                            Socios sin Puesto Asignado ({socios?.total || 0})
                                        </span>
                                    )}
                                    {modoVista === 'busqueda_global' && (
                                        <span className="rounded-md bg-indigo-600 px-2.5 py-1 text-xs font-bold uppercase text-white">
                                            Resultados Globales: "{filtros.buscar}" ({socios?.total || 0})
                                        </span>
                                    )}
                                </div>
                            </div>

                            {/* Selector rápido de salto entre sectores */}
                            <div className="flex items-center gap-2">
                                <label className="text-xs font-medium text-slate-500">Cambiar sector:</label>
                                <select
                                    value={filtros.sector_id || ''}
                                    onChange={(e) => {
                                        if (e.target.value === '') {
                                            volverACarpetas();
                                        } else {
                                            entrarASector(e.target.value);
                                        }
                                    }}
                                    className="rounded-lg border-slate-300 text-xs font-medium"
                                >
                                    <option value="">-- Vista Carpetas --</option>
                                    {sectores.map((s) => (
                                        <option key={s.id} value={s.id}>
                                            {s.nombre} ({s.socios_count})
                                        </option>
                                    ))}
                                    <option value="sin_puesto">Sin Puesto ({sinPuestoCount})</option>
                                </select>
                            </div>
                        </div>

                        {/* Barra de filtro interno y botón Nuevo Socio */}
                        <div className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center">
                            <form onSubmit={ejecutarFiltro} className="flex flex-1 flex-wrap gap-2">
                                <input
                                    type="text"
                                    value={buscar}
                                    onChange={(e) => setBuscar(e.target.value)}
                                    placeholder={
                                        modoVista === 'sector'
                                            ? `Buscar en ${sectorActual?.nombre} por N.° puesto, apellido o CI...`
                                            : 'Buscar por CI, nombre, apellido o N.° puesto...'
                                    }
                                    className="w-full rounded-lg border-slate-300 text-sm sm:w-80"
                                />
                                <select
                                    value={estado}
                                    onChange={(e) => setEstado(e.target.value)}
                                    className="rounded-lg border-slate-300 text-sm"
                                >
                                    <option value="">Todos los estados</option>
                                    <option value="ACTIVO">ACTIVO</option>
                                    <option value="DESCONOCIDO">DESCONOCIDO</option>
                                    <option value="INACTIVO">INACTIVO</option>
                                </select>
                                <button
                                    type="submit"
                                    className="rounded-lg bg-slate-800 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-700"
                                >
                                    Filtrar
                                </button>
                            </form>

                            <button
                                type="button"
                                onClick={abrirNuevo}
                                className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-emerald-700"
                            >
                                {sectorActual ? `+ Nuevo Socio en ${sectorActual.nombre}` : '+ Nuevo Socio'}
                            </button>
                        </div>

                        {/* Tabla de socios del sector */}
                        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                            <div className="overflow-x-auto">
                                <table className="min-w-full divide-y divide-slate-200 text-sm">
                                    <thead className="bg-slate-50 text-xs uppercase text-slate-600">
                                        <tr>
                                            <th className="px-4 py-3 text-left">Puesto(s)</th>
                                            <th className="px-4 py-3 text-left">Socio</th>
                                            <th className="px-4 py-3 text-left">CI</th>
                                            <th className="px-4 py-3 text-left">Teléfono</th>
                                            <th className="px-4 py-3 text-center">Copia CI</th>
                                            <th className="px-4 py-3 text-center">Estado</th>
                                            <th className="px-4 py-3 text-right">Acciones</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                        {!socios || socios.data.length === 0 ? (
                                            <tr>
                                                <td colSpan="7" className="px-4 py-10 text-center text-slate-400">
                                                    No hay socios registrados en esta vista todavía.
                                                </td>
                                            </tr>
                                        ) : (
                                            socios.data.map((socio) => {
                                                const puestosDelSector = sectorActual
                                                    ? socio.puestos.filter((p) => Number(p.sector_id) === Number(sectorActual.id))
                                                    : socio.puestos;
                                                const otrosPuestos = sectorActual
                                                    ? socio.puestos.filter((p) => Number(p.sector_id) !== Number(sectorActual.id))
                                                    : [];

                                                return (
                                                    <tr key={socio.id} className="hover:bg-slate-50">
                                                        {/* Puestos */}
                                                        <td className="px-4 py-3">
                                                            <div className="flex flex-wrap gap-1">
                                                                {puestosDelSector.length === 0 && otrosPuestos.length === 0 ? (
                                                                    <span className="text-xs italic text-slate-400">Sin puesto</span>
                                                                ) : (
                                                                    <>
                                                                        {puestosDelSector.map((p) => (
                                                                            <span
                                                                                key={p.id}
                                                                                className="rounded-md bg-blue-50 px-2.5 py-1 text-xs font-bold text-blue-700 ring-1 ring-blue-600/20"
                                                                            >
                                                                                {p.sector?.nombre} #{p.numero_puesto}
                                                                            </span>
                                                                        ))}
                                                                        {otrosPuestos.map((p) => (
                                                                            <span
                                                                                key={p.id}
                                                                                title="Puesto adicional en otro sector"
                                                                                className="rounded-md bg-slate-100 px-2 py-1 text-[11px] font-medium text-slate-600"
                                                                            >
                                                                                +{p.sector?.nombre} #{p.numero_puesto}
                                                                            </span>
                                                                        ))}
                                                                    </>
                                                                )}
                                                            </div>
                                                        </td>

                                                        {/* Socio */}
                                                        <td className="px-4 py-3 font-semibold text-slate-900">
                                                            {socio.apellidos}, {socio.nombres}
                                                        </td>

                                                        {/* CI */}
                                                        <td className="whitespace-nowrap px-4 py-3 text-xs">
                                                            {esCiTemporal(socio.ci) ? (
                                                                <span className="rounded bg-amber-50 px-2 py-0.5 font-medium text-amber-700 ring-1 ring-amber-500/20">
                                                                    Sin CI ({socio.ci})
                                                                </span>
                                                            ) : (
                                                                <span className="font-mono text-slate-700">
                                                                    {socio.ci} {socio.ci_expedido || ''}
                                                                </span>
                                                            )}
                                                        </td>

                                                        {/* Teléfono */}
                                                        <td className="whitespace-nowrap px-4 py-3 text-xs text-slate-600">
                                                            {socio.telefono || '—'}
                                                        </td>

                                                        {/* Copia CI */}
                                                        <td className="whitespace-nowrap px-4 py-3 text-center text-xs">
                                                            {socio.ci_anverso_path ? (
                                                                <div className="inline-flex items-center gap-1.5">
                                                                    <a
                                                                        href={route('socios.documento', [socio.id, 'anverso'])}
                                                                        target="_blank"
                                                                        rel="noreferrer"
                                                                        className="rounded bg-emerald-50 px-2 py-0.5 font-medium text-emerald-700 hover:bg-emerald-100"
                                                                    >
                                                                        Anverso
                                                                    </a>
                                                                    {socio.ci_reverso_path && (
                                                                        <a
                                                                            href={route('socios.documento', [socio.id, 'reverso'])}
                                                                            target="_blank"
                                                                            rel="noreferrer"
                                                                            className="rounded bg-emerald-50 px-2 py-0.5 font-medium text-emerald-700 hover:bg-emerald-100"
                                                                        >
                                                                            Reverso
                                                                        </a>
                                                                    )}
                                                                </div>
                                                            ) : (
                                                                <span className="text-slate-400">Falta</span>
                                                            )}
                                                        </td>

                                                        {/* Estado */}
                                                        <td className="whitespace-nowrap px-4 py-3 text-center">
                                                            <span
                                                                className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                                                                    socio.estado === 'ACTIVO'
                                                                        ? 'bg-emerald-50 text-emerald-700'
                                                                        : socio.estado === 'DESCONOCIDO'
                                                                        ? 'bg-amber-50 text-amber-700'
                                                                        : 'bg-rose-50 text-rose-700'
                                                                }`}
                                                            >
                                                                {socio.estado}
                                                            </span>
                                                        </td>

                                                        {/* Acciones */}
                                                        <td className="whitespace-nowrap px-4 py-3 text-right">
                                                            <div className="inline-flex items-center gap-1">
                                                                <button
                                                                    type="button"
                                                                    onClick={() => abrirEditar(socio)}
                                                                    title="Editar socio"
                                                                    className="rounded p-1.5 text-amber-600 hover:bg-amber-50"
                                                                >
                                                                    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                                                                    </svg>
                                                                </button>
                                                                <button
                                                                    type="button"
                                                                    onClick={() => eliminarSocio(socio)}
                                                                    title="Eliminar socio"
                                                                    className="rounded p-1.5 text-rose-600 hover:bg-rose-50"
                                                                >
                                                                    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                                                    </svg>
                                                                </button>
                                                            </div>
                                                        </td>
                                                    </tr>
                                                );
                                            })
                                        )}
                                    </tbody>
                                </table>
                            </div>

                            {/* Paginación */}
                            {socios?.links && socios.last_page > 1 && (
                                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-slate-50 px-4 py-3 text-xs">
                                    <span className="text-slate-600">
                                        Mostrando {socios.from} a {socios.to} de {socios.total} registros
                                    </span>
                                    <div className="flex flex-wrap gap-1">
                                        {socios.links.map((link, idx) =>
                                            link.url ? (
                                                <Link
                                                    key={idx}
                                                    href={link.url}
                                                    preserveState
                                                    className={`rounded px-2.5 py-1 font-medium ${
                                                        link.active
                                                            ? 'bg-emerald-600 text-white'
                                                            : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
                                                    }`}
                                                    dangerouslySetInnerHTML={{ __html: link.label }}
                                                />
                                            ) : (
                                                <span
                                                    key={idx}
                                                    className="rounded border border-slate-200 bg-slate-100 px-2.5 py-1 text-slate-400"
                                                    dangerouslySetInnerHTML={{ __html: link.label }}
                                                />
                                            )
                                        )}
                                    </div>
                                </div>
                            )}
                        </div>
                    </>
                )}
            </div>

            {/* MODAL CREAR / EDITAR SOCIO */}
            {modalAbierto && (
                <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-900/60 p-4">
                    <div className="my-8 w-full max-w-2xl rounded-xl bg-white p-6 shadow-xl">
                        <div className="flex items-center justify-between border-b pb-3">
                            <h3 className="text-base font-bold text-slate-900">
                                {editando
                                    ? 'Editar Ficha del Socio'
                                    : sectorActual
                                    ? `Registrar Nuevo Socio — Sector ${sectorActual.nombre}`
                                    : 'Registrar Nuevo Socio'}
                            </h3>
                            <button
                                type="button"
                                onClick={() => setModalAbierto(false)}
                                className="text-slate-400 hover:text-slate-600"
                            >
                                ✕
                            </button>
                        </div>

                        <form onSubmit={guardarSocio} className="mt-4 space-y-4">
                            {/* Bloque de Puesto Inicial (solo al crear) */}
                            {!editando && (
                                <div className="rounded-lg border border-emerald-200 bg-emerald-50/60 p-3.5">
                                    <p className="mb-2 text-xs font-bold uppercase tracking-wide text-emerald-800">
                                        Asignación de Puesto en el Sector
                                    </p>
                                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                                        <div>
                                            <label className="block text-xs font-medium text-slate-700">Sector</label>
                                            <select
                                                value={form.puesto_sector_id}
                                                onChange={(e) => setForm({ ...form, puesto_sector_id: e.target.value })}
                                                className="mt-1 w-full rounded-lg border-slate-300 text-sm"
                                            >
                                                <option value="">-- Sin asignar aún --</option>
                                                {sectores.map((s) => (
                                                    <option key={s.id} value={s.id}>
                                                        {s.nombre}
                                                    </option>
                                                ))}
                                            </select>
                                            {errors.puesto_sector_id && (
                                                <p className="mt-1 text-xs text-rose-600">{errors.puesto_sector_id}</p>
                                            )}
                                        </div>

                                        <div>
                                            <label className="block text-xs font-medium text-slate-700">
                                                N.° de Puesto (Opcional)
                                            </label>
                                            <input
                                                type="text"
                                                value={form.numero_puesto}
                                                onChange={(e) => setForm({ ...form, numero_puesto: e.target.value })}
                                                placeholder="Ej: 1, 2, 15A..."
                                                className="mt-1 w-full rounded-lg border-slate-300 text-sm"
                                            />
                                            {errors.numero_puesto && (
                                                <p className="mt-1 text-xs text-rose-600">{errors.numero_puesto}</p>
                                            )}
                                        </div>

                                        <div>
                                            <label className="block text-xs font-medium text-slate-700">
                                                Tarifa Luz Fija (Bs.)
                                            </label>
                                            <input
                                                type="number"
                                                step="0.50"
                                                min="0"
                                                value={form.tarifa_luz_fija}
                                                onChange={(e) => setForm({ ...form, tarifa_luz_fija: e.target.value })}
                                                className="mt-1 w-full rounded-lg border-slate-300 text-sm"
                                            />
                                        </div>
                                    </div>
                                    <p className="mt-1.5 text-[11px] text-emerald-700">
                                        Si el socio tiene más de un puesto, podrás agregar los adicionales desde "Puestos y Sectores".
                                    </p>
                                </div>
                            )}

                            {/* Apellidos y Nombres */}
                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                <div>
                                    <label className="block text-xs font-medium text-slate-700">Apellidos *</label>
                                    <input
                                        type="text"
                                        value={form.apellidos}
                                        onChange={(e) => setForm({ ...form, apellidos: e.target.value.toUpperCase() })}
                                        className="mt-1 w-full rounded-lg border-slate-300 text-sm uppercase"
                                        required
                                    />
                                    {errors.apellidos && <p className="mt-1 text-xs text-rose-600">{errors.apellidos}</p>}
                                </div>

                                <div>
                                    <label className="block text-xs font-medium text-slate-700">Nombres *</label>
                                    <input
                                        type="text"
                                        value={form.nombres}
                                        onChange={(e) => setForm({ ...form, nombres: e.target.value.toUpperCase() })}
                                        className="mt-1 w-full rounded-lg border-slate-300 text-sm uppercase"
                                        required
                                    />
                                    {errors.nombres && <p className="mt-1 text-xs text-rose-600">{errors.nombres}</p>}
                                </div>
                            </div>

                            {/* CI (Opcional), Expedido y Teléfono */}
                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                                <div>
                                    <label className="block text-xs font-medium text-slate-700">
                                        N.° Cédula (CI) — Opcional
                                    </label>
                                    <input
                                        type="text"
                                        value={form.ci}
                                        onChange={(e) => setForm({ ...form, ci: e.target.value })}
                                        placeholder="Vacío = código automático"
                                        className="mt-1 w-full rounded-lg border-slate-300 text-sm"
                                    />
                                    {errors.ci && <p className="mt-1 text-xs text-rose-600">{errors.ci}</p>}
                                </div>

                                <div>
                                    <label className="block text-xs font-medium text-slate-700">Expedido</label>
                                    <select
                                        value={form.ci_expedido}
                                        onChange={(e) => setForm({ ...form, ci_expedido: e.target.value })}
                                        className="mt-1 w-full rounded-lg border-slate-300 text-sm"
                                    >
                                        {EXPEDIDOS.map((exp) => (
                                            <option key={exp} value={exp}>
                                                {exp}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div>
                                    <label className="block text-xs font-medium text-slate-700">Teléfono / Celular</label>
                                    <input
                                        type="text"
                                        value={form.telefono}
                                        onChange={(e) => setForm({ ...form, telefono: e.target.value })}
                                        placeholder="Ej: 70012345"
                                        className="mt-1 w-full rounded-lg border-slate-300 text-sm"
                                    />
                                </div>
                            </div>

                            {/* Estado y Fecha de Ingreso */}
                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                <div>
                                    <label className="block text-xs font-medium text-slate-700">Estado del Socio</label>
                                    <select
                                        value={form.estado}
                                        onChange={(e) => setForm({ ...form, estado: e.target.value })}
                                        className="mt-1 w-full rounded-lg border-slate-300 text-sm"
                                    >
                                        <option value="ACTIVO">ACTIVO</option>
                                        <option value="DESCONOCIDO">DESCONOCIDO</option>
                                        <option value="INACTIVO">INACTIVO</option>
                                    </select>
                                </div>

                                <div>
                                    <label className="block text-xs font-medium text-slate-700">Fecha de Ingreso</label>
                                    <input
                                        type="date"
                                        value={form.fecha_ingreso}
                                        onChange={(e) => setForm({ ...form, fecha_ingreso: e.target.value })}
                                        className="mt-1 w-full rounded-lg border-slate-300 text-sm"
                                    />
                                </div>
                            </div>

                            {/* Foto / PDF de Cédula */}
                            <div>
                                <label className="block text-xs font-medium text-slate-700">
                                    Fotocopia / Foto de CI (Anverso y Reverso — máx. 2 archivos)
                                </label>
                                <input
                                    type="file"
                                    multiple
                                    accept=".jpg,.jpeg,.png,.webp,.pdf"
                                    onChange={(e) => setForm({ ...form, ci_archivos: e.target.files })}
                                    className="mt-1 block w-full text-xs text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-slate-100 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-slate-700 hover:file:bg-slate-200"
                                />
                                {errors['ci_archivos.0'] && (
                                    <p className="mt-1 text-xs text-rose-600">{errors['ci_archivos.0']}</p>
                                )}
                            </div>

                            {/* Observaciones */}
                            <div>
                                <label className="block text-xs font-medium text-slate-700">Observaciones</label>
                                <textarea
                                    rows="2"
                                    value={form.observaciones}
                                    onChange={(e) => setForm({ ...form, observaciones: e.target.value })}
                                    className="mt-1 w-full rounded-lg border-slate-300 text-sm"
                                />
                            </div>

                            <div className="flex justify-end gap-2 border-t pt-3">
                                <button
                                    type="button"
                                    onClick={() => setModalAbierto(false)}
                                    className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-medium text-slate-700"
                                >
                                    Cancelar
                                </button>
                                <button
                                    type="submit"
                                    disabled={guardando}
                                    className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                                >
                                    {guardando ? 'Guardando...' : 'Guardar Ficha'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </AuthenticatedLayout>
    );
}
