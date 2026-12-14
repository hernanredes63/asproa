import { useState } from 'react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, router, useForm } from '@inertiajs/react';

export default function Socios({ socios, filtros }) {
    const [buscar, setBuscar] = useState(filtros.buscar || '');
    const [estado, setEstado] = useState(filtros.estado || '');
    const [modalAbierto, setModalAbierto] = useState(false);
    const [editando, setEditando] = useState(null);
    const [visorCi, setVisorCi] = useState(null);

    const { data, setData, post, processing, errors, reset, clearErrors } = useForm({
        ci: '',
        ci_expedido: 'SC',
        nombres: '',
        apellidos: '',
        telefono: '',
        direccion: '',
        fecha_ingreso: '',
        estado: 'ACTIVO',
        observaciones: '',
        ci_archivos: [],
    });

    const filtrar = (e) => {
        e.preventDefault();
        router.get(route('socios.index'), { buscar, estado }, { preserveState: true, replace: true });
    };

    const abrirNuevo = () => {
        setEditando(null);
        clearErrors();
        reset();
        setModalAbierto(true);
    };

    const abrirEditar = (socio) => {
        setEditando(socio);
        clearErrors();
        setData({
            ci: socio.ci || '',
            ci_expedido: socio.ci_expedido || 'SC',
            nombres: socio.nombres || '',
            apellidos: socio.apellidos || '',
            telefono: socio.telefono || '',
            direccion: socio.direccion || '',
            fecha_ingreso: socio.fecha_ingreso || '',
            estado: socio.estado || 'ACTIVO',
            observaciones: socio.observaciones || '',
            ci_archivos: [],
        });
        setModalAbierto(true);
    };

    const handleSeleccionArchivos = (e) => {
        const seleccionados = Array.from(e.target.files || []).slice(0, 2);
        setData('ci_archivos', seleccionados);
    };

    const guardar = (e) => {
        e.preventDefault();
        if (editando) {
            router.post(
                route('socios.update', editando.id),
                { ...data, _method: 'PUT' },
                {
                    forceFormData: true,
                    onSuccess: () => setModalAbierto(false),
                }
            );
        } else {
            post(route('socios.store'), {
                forceFormData: true,
                onSuccess: () => setModalAbierto(false),
            });
        }
    };

    const eliminar = (socio) => {
        if (confirm(`¿Eliminar del padrón a ${socio.nombres} ${socio.apellidos}?`)) {
            router.delete(route('socios.destroy', socio.id));
        }
    };

    const renderPreviewArchivo = (socio, lado, titulo) => {
        const path = lado === 'reverso' ? socio.ci_reverso_path : socio.ci_anverso_path;
        if (!path) return null;

        const url = route('socios.documento', { socio: socio.id, lado });
        const esPdf = path.toLowerCase().endsWith('.pdf');

        return (
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                {titulo && (
                    <p className="mb-2 text-center text-xs font-semibold text-slate-600">{titulo}</p>
                )}
                {esPdf ? (
                    <iframe src={url} title={titulo || 'Cédula PDF'} className="h-96 w-full rounded border" />
                ) : (
                    <img
                        src={url}
                        alt={titulo || 'Cédula de Identidad'}
                        className="mx-auto max-h-96 rounded object-contain"
                    />
                )}
            </div>
        );
    };

    return (
        <AuthenticatedLayout header="Padrón de Socios y Cédulas de Identidad">
            <Head title="Socios - A.S.P.R.O.A." />

            <div className="space-y-4">
                {/* Barra de búsqueda y acción */}
                <div className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center">
                    <form onSubmit={filtrar} className="flex flex-1 flex-wrap gap-2">
                        <input
                            type="text"
                            value={buscar}
                            onChange={(e) => setBuscar(e.target.value)}
                            placeholder="Buscar por CI, nombre, apellido o N.º puesto..."
                            className="w-full rounded-lg border-slate-300 text-sm sm:w-80"
                        />
                        <select
                            value={estado}
                            onChange={(e) => setEstado(e.target.value)}
                            className="rounded-lg border-slate-300 text-sm"
                        >
                            <option value="">Todos los estados</option>
                            <option value="ACTIVO">Activos</option>
                            <option value="DESCONOCIDO">Desconocidos</option>
                            <option value="INACTIVO">Inactivos</option>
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
                        + Nuevo Socio
                    </button>
                </div>

                {/* Tabla de socios */}
                <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                    <div className="overflow-x-auto">
                        <table className="min-w-full divide-y divide-slate-200 text-sm">
                            <thead className="bg-slate-50 text-xs uppercase text-slate-600">
                                <tr>
                                    <th className="px-4 py-3 text-left">CI</th>
                                    <th className="px-4 py-3 text-left">Socio</th>
                                    <th className="px-4 py-3 text-left">Teléfono</th>
                                    <th className="px-4 py-3 text-left">Puestos Asignados</th>
                                    <th className="px-4 py-3 text-center">Copia CI</th>
                                    <th className="px-4 py-3 text-center">Estado</th>
                                    <th className="px-4 py-3 text-right">Acciones</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {socios.data.length === 0 ? (
                                    <tr>
                                        <td colSpan="7" className="px-4 py-8 text-center text-slate-400">
                                            No hay socios registrados con los filtros actuales.
                                        </td>
                                    </tr>
                                ) : (
                                    socios.data.map((socio) => (
                                        <tr key={socio.id} className="hover:bg-slate-50">
                                            <td className="whitespace-nowrap px-4 py-3 font-mono text-xs font-semibold text-slate-800">
                                                {socio.ci} {socio.ci_expedido}
                                            </td>
                                            <td className="px-4 py-3 font-medium text-slate-900">
                                                {socio.apellidos}, {socio.nombres}
                                            </td>
                                            <td className="whitespace-nowrap px-4 py-3 text-xs text-slate-600">
                                                {socio.telefono || '—'}
                                            </td>
                                            <td className="px-4 py-3">
                                                <div className="flex flex-wrap gap-1">
                                                    {socio.puestos?.length > 0 ? (
                                                        socio.puestos.map((p) => (
                                                            <span
                                                                key={p.id}
                                                                className="rounded bg-blue-50 px-2 py-0.5 text-[11px] font-medium text-blue-700 ring-1 ring-blue-600/20"
                                                            >
                                                                {p.sector?.nombre} #{p.numero_puesto}
                                                            </span>
                                                        ))
                                                    ) : (
                                                        <span className="text-xs text-slate-400">Sin puesto</span>
                                                    )}
                                                </div>
                                            </td>
                                            <td className="whitespace-nowrap px-4 py-3 text-center">
                                                {socio.ci_anverso_path || socio.ci_reverso_path ? (
                                                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
                                                        Cargado
                                                    </span>
                                                ) : (
                                                    <span className="text-xs text-slate-400">Falta</span>
                                                )}
                                            </td>
                                            <td className="whitespace-nowrap px-4 py-3 text-center">
                                                <span
                                                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                                                        socio.estado === 'ACTIVO'
                                                            ? 'bg-emerald-100 text-emerald-800'
                                                            : socio.estado === 'DESCONOCIDO'
                                                            ? 'bg-rose-100 text-rose-800'
                                                            : 'bg-slate-200 text-slate-700'
                                                    }`}
                                                >
                                                    {socio.estado}
                                                </span>
                                            </td>
                                            <td className="whitespace-nowrap px-4 py-3 text-right">
                                                <div className="inline-flex items-center gap-1.5">
                                                    {(socio.ci_anverso_path || socio.ci_reverso_path) && (
                                                        <button
                                                            type="button"
                                                            onClick={() => setVisorCi(socio)}
                                                            title="Ver copia de Cédula de Identidad"
                                                            className="rounded p-1.5 text-sky-600 hover:bg-sky-50"
                                                        >
                                                            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                                                            </svg>
                                                        </button>
                                                    )}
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
                                                        onClick={() => eliminar(socio)}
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
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            {/* Modal Crear / Editar Socio */}
            {modalAbierto && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
                    <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl bg-white p-6 shadow-xl">
                        <h3 className="text-base font-bold text-slate-900">
                            {editando ? 'Editar Datos del Socio' : 'Registrar Nuevo Socio'}
                        </h3>

                        <form onSubmit={guardar} className="mt-4 space-y-4">
                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                                <div className="sm:col-span-2">
                                    <label className="block text-xs font-medium text-slate-700">Cédula de Identidad *</label>
                                    <input
                                        type="text"
                                        value={data.ci}
                                        onChange={(e) => setData('ci', e.target.value)}
                                        className="mt-1 w-full rounded-lg border-slate-300 text-sm"
                                        required
                                    />
                                    {errors.ci && <p className="mt-1 text-xs text-rose-600">{errors.ci}</p>}
                                </div>
                                <div>
                                    <label className="block text-xs font-medium text-slate-700">Expedido</label>
                                    <select
                                        value={data.ci_expedido}
                                        onChange={(e) => setData('ci_expedido', e.target.value)}
                                        className="mt-1 w-full rounded-lg border-slate-300 text-sm"
                                    >
                                        <option value="SC">SC</option>
                                        <option value="LP">LP</option>
                                        <option value="CB">CB</option>
                                        <option value="OR">OR</option>
                                        <option value="PT">PT</option>
                                        <option value="TJ">TJ</option>
                                        <option value="CH">CH</option>
                                        <option value="BE">BE</option>
                                        <option value="PD">PD</option>
                                    </select>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <div>
                                    <label className="block text-xs font-medium text-slate-700">Nombres *</label>
                                    <input
                                        type="text"
                                        value={data.nombres}
                                        onChange={(e) => setData('nombres', e.target.value)}
                                        className="mt-1 w-full rounded-lg border-slate-300 text-sm"
                                        required
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-medium text-slate-700">Apellidos *</label>
                                    <input
                                        type="text"
                                        value={data.apellidos}
                                        onChange={(e) => setData('apellidos', e.target.value)}
                                        className="mt-1 w-full rounded-lg border-slate-300 text-sm"
                                        required
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                                <div>
                                    <label className="block text-xs font-medium text-slate-700">Teléfono / Celular</label>
                                    <input
                                        type="text"
                                        value={data.telefono}
                                        onChange={(e) => setData('telefono', e.target.value)}
                                        className="mt-1 w-full rounded-lg border-slate-300 text-sm"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-medium text-slate-700">Fecha de Ingreso</label>
                                    <input
                                        type="date"
                                        value={data.fecha_ingreso}
                                        onChange={(e) => setData('fecha_ingreso', e.target.value)}
                                        className="mt-1 w-full rounded-lg border-slate-300 text-sm"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-medium text-slate-700">Estado</label>
                                    <select
                                        value={data.estado}
                                        onChange={(e) => setData('estado', e.target.value)}
                                        className="mt-1 w-full rounded-lg border-slate-300 text-sm"
                                    >
                                        <option value="ACTIVO">ACTIVO</option>
                                        <option value="DESCONOCIDO">DESCONOCIDO</option>
                                        <option value="INACTIVO">INACTIVO</option>
                                    </select>
                                </div>
                            </div>

                            {/* Un solo espacio unificado para subir Anverso y Reverso */}
                            <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 p-4">
                                <label className="block text-xs font-semibold text-slate-700">
                                    Copia de Cédula de Identidad (Anverso y Reverso)
                                </label>
                                <p className="mt-0.5 text-[11px] text-slate-500">
                                    Sube 1 sola imagen/PDF con ambos lados escaneados, o selecciona las 2 fotos (anverso y reverso) a la vez.
                                </p>
                                <input
                                    type="file"
                                    multiple
                                    accept="image/*,.pdf"
                                    onChange={handleSeleccionArchivos}
                                    className="mt-2 block w-full text-xs text-slate-600 file:mr-3 file:rounded-md file:border-0 file:bg-emerald-600 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white hover:file:bg-emerald-700"
                                />
                                {data.ci_archivos.length > 0 && (
                                    <div className="mt-2 flex flex-wrap gap-1.5">
                                        {data.ci_archivos.map((file, idx) => (
                                            <span
                                                key={idx}
                                                className="rounded bg-emerald-100 px-2 py-0.5 text-[11px] font-medium text-emerald-800"
                                            >
                                                {file.name}
                                            </span>
                                        ))}
                                    </div>
                                )}
                                {(errors.ci_archivos || errors['ci_archivos.0'] || errors['ci_archivos.1']) && (
                                    <p className="mt-1 text-xs text-rose-600">
                                        {errors.ci_archivos || errors['ci_archivos.0'] || errors['ci_archivos.1']}
                                    </p>
                                )}
                            </div>

                            <div className="flex justify-end gap-2 pt-2">
                                <button
                                    type="button"
                                    onClick={() => setModalAbierto(false)}
                                    className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                                >
                                    Cancelar
                                </button>
                                <button
                                    type="submit"
                                    disabled={processing}
                                    className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                                >
                                    {processing ? 'Guardando...' : 'Guardar Socio'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Modal Visor Privado de CI */}
            {visorCi && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/75 p-4">
                    <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-xl bg-white p-6 shadow-xl">
                        <div className="flex items-center justify-between border-b pb-3">
                            <div>
                                <h3 className="text-base font-bold text-slate-900">
                                    Cédula de Identidad — {visorCi.nombres} {visorCi.apellidos}
                                </h3>
                                <p className="text-xs text-slate-500">
                                    CI: {visorCi.ci} {visorCi.ci_expedido}
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setVisorCi(null)}
                                className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-200"
                            >
                                Cerrar
                            </button>
                        </div>

                        <div
                            className={`mt-4 grid grid-cols-1 gap-4 ${
                                visorCi.ci_anverso_path && visorCi.ci_reverso_path ? 'md:grid-cols-2' : ''
                            }`}
                        >
                            {visorCi.ci_anverso_path &&
                                renderPreviewArchivo(
                                    visorCi,
                                    'anverso',
                                    visorCi.ci_reverso_path ? 'ANVERSO' : 'COPIA DE CÉDULA DE IDENTIDAD'
                                )}
                            {visorCi.ci_reverso_path &&
                                renderPreviewArchivo(visorCi, 'reverso', 'REVERSO')}
                        </div>
                    </div>
                </div>
            )}
        </AuthenticatedLayout>
    );
}