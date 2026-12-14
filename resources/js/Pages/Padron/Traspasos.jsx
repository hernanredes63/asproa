import { useState } from 'react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, router, useForm } from '@inertiajs/react';

export default function Traspasos({ traspasos, puestos, socios, filtros }) {
    const [buscar, setBuscar] = useState(filtros.buscar || '');
    const [modalTraspaso, setModalTraspaso] = useState(false);
    const [modalIrregular, setModalIrregular] = useState(false);
    const [visorDoc, setVisorDoc] = useState(null);

    const formTraspaso = useForm({
        puesto_id: '',
        socio_nuevo_id: '',
        tipo_traspaso: 'REGULAR_ADMINISTRACION',
        fecha_traspaso: new Date().toISOString().slice(0, 10),
        observaciones: '',
        documento_respaldo: null,
    });

    const formIrregular = useForm({
        puesto_id: '',
        desconocer_socio: true,
        motivo: '',
    });

    const puestoSeleccionado = puestos.find((p) => Number(p.id) === Number(formTraspaso.data.puesto_id));
    const deudaPuesto = Number(puestoSeleccionado?.deuda_pendiente_total || 0);
    const bloqueadoPorDeuda =
        puestoSeleccionado && formTraspaso.data.tipo_traspaso === 'REGULAR_ADMINISTRACION' && deudaPuesto > 0;

    const filtrar = (e) => {
        e.preventDefault();
        router.get(route('traspasos.index'), { buscar }, { preserveState: true, replace: true });
    };

    const guardarTraspaso = (e) => {
        e.preventDefault();
        if (bloqueadoPorDeuda) return;

        formTraspaso.post(route('traspasos.store'), {
            forceFormData: true,
            onSuccess: () => {
                setModalTraspaso(false);
                formTraspaso.reset();
            },
        });
    };

    const guardarSancion = (e) => {
        e.preventDefault();
        formIrregular.post(route('traspasos.sancionar'), {
            onSuccess: () => {
                setModalIrregular(false);
                formIrregular.reset();
            },
        });
    };

    return (
        <AuthenticatedLayout header="Traspasos y Cambio de Titularidad de Puestos">
            <Head title="Traspasos de Puestos - A.S.P.R.O.A." />

            <div className="space-y-4">
                {/* Barra superior */}
                <div className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm lg:flex-row lg:items-center">
                    <form onSubmit={filtrar} className="flex flex-1 flex-wrap gap-2">
                        <input
                            type="text"
                            value={buscar}
                            onChange={(e) => setBuscar(e.target.value)}
                            placeholder="Buscar por N.º puesto, socio anterior o nuevo..."
                            className="w-full rounded-lg border-slate-300 text-sm sm:w-80"
                        />
                        <button
                            type="submit"
                            className="rounded-lg bg-slate-800 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-700"
                        >
                            Filtrar
                        </button>
                    </form>

                    <div className="flex flex-wrap gap-2">
                        <button
                            type="button"
                            onClick={() => setModalIrregular(true)}
                            className="rounded-lg border border-rose-300 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                        >
                            Reportar Traspaso Irregular
                        </button>
                        <button
                            type="button"
                            onClick={() => setModalTraspaso(true)}
                            className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-emerald-700"
                        >
                            + Registrar Traspaso
                        </button>
                    </div>
                </div>

                {/* Tabla historial de traspasos */}
                <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                    <div className="overflow-x-auto">
                        <table className="min-w-full divide-y divide-slate-200 text-sm">
                            <thead className="bg-slate-50 text-xs uppercase text-slate-600">
                                <tr>
                                    <th className="px-4 py-3 text-left">Fecha</th>
                                    <th className="px-4 py-3 text-left">Sector / Puesto</th>
                                    <th className="px-4 py-3 text-left">Titular Anterior</th>
                                    <th className="px-4 py-3 text-left">Nuevo Titular</th>
                                    <th className="px-4 py-3 text-center">Modalidad</th>
                                    <th className="px-4 py-3 text-right">Respaldo</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {traspasos.data.length === 0 ? (
                                    <tr>
                                        <td colSpan="6" className="px-4 py-8 text-center text-slate-400">
                                            No se han registrado traspasos de puestos.
                                        </td>
                                    </tr>
                                ) : (
                                    traspasos.data.map((t) => (
                                        <tr key={t.id} className="hover:bg-slate-50">
                                            <td className="whitespace-nowrap px-4 py-3 text-xs font-medium text-slate-600">
                                                {String(t.fecha_traspaso).slice(0, 10)}
                                            </td>
                                            <td className="whitespace-nowrap px-4 py-3">
                                                <span className="font-medium text-slate-700">{t.puesto?.sector?.nombre}</span>{' '}
                                                <span className="font-mono font-bold text-slate-900">#{t.puesto?.numero_puesto}</span>
                                            </td>
                                            <td className="px-4 py-3 text-xs text-slate-600">
                                                <div className="font-medium text-slate-800">
                                                    {t.socio_anterior?.apellidos}, {t.socio_anterior?.nombres}
                                                </div>
                                                <div className="text-[11px] text-slate-400">CI: {t.socio_anterior?.ci}</div>
                                            </td>
                                            <td className="px-4 py-3 text-xs text-slate-600">
                                                <div className="font-semibold text-emerald-800">
                                                    {t.socio_nuevo?.apellidos}, {t.socio_nuevo?.nombres}
                                                </div>
                                                <div className="text-[11px] text-slate-400">CI: {t.socio_nuevo?.ci}</div>
                                            </td>
                                            <td className="whitespace-nowrap px-4 py-3 text-center">
                                                <span
                                                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                                                        t.tipo_traspaso === 'REGULAR_ADMINISTRACION'
                                                            ? 'bg-emerald-100 text-emerald-800'
                                                            : 'bg-amber-100 text-amber-800'
                                                    }`}
                                                >
                                                    {t.tipo_traspaso === 'REGULAR_ADMINISTRACION'
                                                        ? 'Regular'
                                                        : 'Regularización'}
                                                </span>
                                            </td>
                                            <td className="whitespace-nowrap px-4 py-3 text-right">
                                                {t.documento_respaldo_path ? (
                                                    <button
                                                        type="button"
                                                        onClick={() => setVisorDoc(t)}
                                                        title="Ver documento de respaldo"
                                                        className="rounded p-1.5 text-sky-600 hover:bg-sky-50"
                                                    >
                                                        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                                                        </svg>
                                                    </button>
                                                ) : (
                                                    <span className="text-xs text-slate-400">—</span>
                                                )}
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            {/* Modal Registrar Traspaso */}
            {modalTraspaso && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
                    <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-xl bg-white p-6 shadow-xl">
                        <h3 className="text-base font-bold text-slate-900">Registrar Traspaso de Puesto</h3>
                        <p className="mt-0.5 text-xs text-slate-500">
                            Los recibos anteriores permanecerán a nombre del socio saliente; los futuros saldrán a nombre del nuevo titular.
                        </p>

                        <form onSubmit={guardarTraspaso} className="mt-4 space-y-4">
                            <div>
                                <label className="block text-xs font-medium text-slate-700">Puesto a Traspasar *</label>
                                <select
                                    value={formTraspaso.data.puesto_id}
                                    onChange={(e) => formTraspaso.setData('puesto_id', e.target.value)}
                                    className="mt-1 w-full rounded-lg border-slate-300 text-sm"
                                    required
                                >
                                    <option value="">Seleccione puesto...</option>
                                    {puestos.map((p) => (
                                        <option key={p.id} value={p.id}>
                                            {p.sector?.nombre} #{p.numero_puesto} — Actual: {p.socio?.apellidos}, {p.socio?.nombres}
                                        </option>
                                    ))}
                                </select>
                                {formTraspaso.errors.puesto_id && (
                                    <p className="mt-1 text-xs text-rose-600">{formTraspaso.errors.puesto_id}</p>
                                )}
                            </div>

                            {/* Verificación automática de solvencia */}
                            {puestoSeleccionado && (
                                <div
                                    className={`rounded-lg border p-3 text-xs ${
                                        deudaPuesto > 0
                                            ? 'border-rose-200 bg-rose-50 text-rose-800'
                                            : 'border-emerald-200 bg-emerald-50 text-emerald-800'
                                    }`}
                                >
                                    {deudaPuesto > 0 ? (
                                        <p>
                                            <strong>Puesto con deuda pendiente:</strong> Bs. {deudaPuesto.toFixed(2)} ({puestoSeleccionado.recibos_pendientes_count} recibo/s). Para traspaso regular debe cancelar primero en Rendición.
                                        </p>
                                    ) : (
                                        <p>
                                            <strong>Solvencia verificada:</strong> Deuda cero en recibos de Luz y Sitiaje. Habilitado para traspaso regular.
                                        </p>
                                    )}
                                </div>
                            )}

                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <div>
                                    <label className="block text-xs font-medium text-slate-700">Modalidad de Traspaso *</label>
                                    <select
                                        value={formTraspaso.data.tipo_traspaso}
                                        onChange={(e) => formTraspaso.setData('tipo_traspaso', e.target.value)}
                                        className="mt-1 w-full rounded-lg border-slate-300 text-sm"
                                    >
                                        <option value="REGULAR_ADMINISTRACION">Regular en Administración</option>
                                        <option value="REGULARIZACION_POSTERIOR">Regularización Autorizada por Directiva</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-xs font-medium text-slate-700">Fecha de Traspaso *</label>
                                    <input
                                        type="date"
                                        value={formTraspaso.data.fecha_traspaso}
                                        onChange={(e) => formTraspaso.setData('fecha_traspaso', e.target.value)}
                                        className="mt-1 w-full rounded-lg border-slate-300 text-sm"
                                        required
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="block text-xs font-medium text-slate-700">Nuevo Socio Titular *</label>
                                <select
                                    value={formTraspaso.data.socio_nuevo_id}
                                    onChange={(e) => formTraspaso.setData('socio_nuevo_id', e.target.value)}
                                    className="mt-1 w-full rounded-lg border-slate-300 text-sm"
                                    required
                                >
                                    <option value="">Seleccione nuevo titular...</option>
                                    {socios.map((s) => (
                                        <option key={s.id} value={s.id}>
                                            {s.apellidos}, {s.nombres} — CI: {s.ci} {s.ci_expedido}
                                        </option>
                                    ))}
                                </select>
                                {formTraspaso.errors.socio_nuevo_id && (
                                    <p className="mt-1 text-xs text-rose-600">{formTraspaso.errors.socio_nuevo_id}</p>
                                )}
                            </div>

                            <div>
                                <label className="block text-xs font-medium text-slate-700">
                                    Acta o Documento de Traspaso (Imagen o PDF)
                                </label>
                                <input
                                    type="file"
                                    accept="image/*,.pdf"
                                    onChange={(e) => formTraspaso.setData('documento_respaldo', e.target.files[0])}
                                    className="mt-1 block w-full text-xs text-slate-600"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-medium text-slate-700">Observaciones</label>
                                <textarea
                                    rows="2"
                                    value={formTraspaso.data.observaciones}
                                    onChange={(e) => formTraspaso.setData('observaciones', e.target.value)}
                                    className="mt-1 w-full rounded-lg border-slate-300 text-sm"
                                />
                            </div>

                            <div className="flex justify-end gap-2 pt-2">
                                <button
                                    type="button"
                                    onClick={() => setModalTraspaso(false)}
                                    className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-medium text-slate-700"
                                >
                                    Cancelar
                                </button>
                                <button
                                    type="submit"
                                    disabled={formTraspaso.processing || bloqueadoPorDeuda}
                                    className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                                >
                                    Confirmar Traspaso
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Modal Sanción por Traspaso Irregular */}
            {modalIrregular && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
                    <div className="w-full max-w-lg rounded-xl bg-white p-6 shadow-xl">
                        <h3 className="text-base font-bold text-rose-700">
                            Suspender Puesto por Traspaso Fuera de Administración
                        </h3>
                        <p className="mt-1 text-xs text-slate-500">
                            Suspende el puesto y corta los servicios de Luz y Sitiaje hasta que las partes regularicen ante la directiva.
                        </p>

                        <form onSubmit={guardarSancion} className="mt-4 space-y-4">
                            <div>
                                <label className="block text-xs font-medium text-slate-700">Puesto Detectado *</label>
                                <select
                                    value={formIrregular.data.puesto_id}
                                    onChange={(e) => formIrregular.setData('puesto_id', e.target.value)}
                                    className="mt-1 w-full rounded-lg border-slate-300 text-sm"
                                    required
                                >
                                    <option value="">Seleccione puesto...</option>
                                    {puestos.map((p) => (
                                        <option key={p.id} value={p.id}>
                                            {p.sector?.nombre} #{p.numero_puesto} — Titular registrado: {p.socio?.apellidos}, {p.socio?.nombres}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <label className="flex items-center gap-2 text-xs text-slate-700">
                                <input
                                    type="checkbox"
                                    checked={formIrregular.data.desconocer_socio}
                                    onChange={(e) => formIrregular.setData('desconocer_socio', e.target.checked)}
                                    className="rounded border-slate-300 text-rose-600"
                                />
                                Marcar también al titular registrado como <strong>DESCONOCIDO</strong> en el padrón
                            </label>

                            <div>
                                <label className="block text-xs font-medium text-slate-700">Detalle / Motivo Obligatorio *</label>
                                <textarea
                                    rows="3"
                                    value={formIrregular.data.motivo}
                                    onChange={(e) => formIrregular.setData('motivo', e.target.value)}
                                    placeholder="Ej. Puesto ocupado por tercera persona sin autorización ni cancelación de deuda..."
                                    className="mt-1 w-full rounded-lg border-slate-300 text-sm"
                                    required
                                />
                            </div>

                            <div className="flex justify-end gap-2">
                                <button
                                    type="button"
                                    onClick={() => setModalIrregular(false)}
                                    className="rounded-lg border px-4 py-2 text-xs"
                                >
                                    Cancelar
                                </button>
                                <button
                                    type="submit"
                                    disabled={formIrregular.processing}
                                    className="rounded-lg bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700"
                                >
                                    Suspender Servicios
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Modal Visor de Documento de Traspaso */}
            {visorDoc && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/75 p-4">
                    <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-xl bg-white p-6 shadow-xl">
                        <div className="flex items-center justify-between border-b pb-3">
                            <h3 className="text-base font-bold text-slate-900">
                                Documento de Traspaso — Puesto #{visorDoc.puesto?.numero_puesto} ({visorDoc.puesto?.sector?.nombre})
                            </h3>
                            <button
                                type="button"
                                onClick={() => setVisorDoc(null)}
                                className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700"
                            >
                                Cerrar
                            </button>
                        </div>
                        <div className="mt-4">
                            {visorDoc.documento_respaldo_path?.toLowerCase().endsWith('.pdf') ? (
                                <iframe
                                    src={route('traspasos.respaldo', visorDoc.id)}
                                    title="Respaldo de traspaso"
                                    className="h-[70vh] w-full rounded border"
                                />
                            ) : (
                                <img
                                    src={route('traspasos.respaldo', visorDoc.id)}
                                    alt="Respaldo de traspaso"
                                    className="mx-auto max-h-[70vh] rounded object-contain"
                                />
                            )}
                        </div>
                    </div>
                </div>
            )}
        </AuthenticatedLayout>
    );
}