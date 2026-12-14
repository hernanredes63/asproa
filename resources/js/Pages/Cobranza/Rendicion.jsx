import { useState } from 'react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, router } from '@inertiajs/react';

export default function Rendicion({ periodos, sectores, recibos, filtros }) {
    const [periodoId, setPeriodoId] = useState(filtros.periodo_id || '');
    const [sectorId, setSectorId] = useState(filtros.sector_id || '');
    const [servicio, setServicio] = useState(filtros.servicio || 'LUZ');
    const [seleccionados, setSeleccionados] = useState({});
    const [enviando, setEnviando] = useState(false);

    const filtrar = (p = periodoId, s = sectorId, srv = servicio) => {
        setSeleccionados({});
        router.get(
            route('cobranza.rendicion'),
            { periodo_id: p, sector_id: s, servicio: srv },
            { preserveState: true, replace: true }
        );
    };

    const toggleRecibo = (recibo) => {
        setSeleccionados((prev) => {
            const copia = { ...prev };
            if (copia[recibo.id]) {
                delete copia[recibo.id];
            } else {
                copia[recibo.id] = {
                    recibo_id: recibo.id,
                    metodo_pago: 'EFECTIVO',
                    nro_comprobante_qr: '',
                    comprobante_qr: null,
                };
            }
            return copia;
        });
    };

    const actualizarCampo = (id, campo, valor) => {
        setSeleccionados((prev) => ({
            ...prev,
            [id]: { ...prev[id], [campo]: valor },
        }));
    };

    const listaSeleccionada = Object.values(seleccionados);
    const totalSeleccionado = recibos
        .filter((r) => seleccionados[r.id])
        .reduce((acc, r) => acc + Number(r.monto), 0);

    const guardarRendicion = (e) => {
        e.preventDefault();
        if (listaSeleccionada.length === 0) return;

        setEnviando(true);
        router.post(
            route('cobranza.registrar-pagos'),
            { pagos: listaSeleccionada },
            {
                forceFormData: true,
                onSuccess: () => setSeleccionados({}),
                onFinish: () => setEnviando(false),
            }
        );
    };

    return (
        <AuthenticatedLayout header="Rendición de Cobros y Respaldos QR">
            <Head title="Rendición de Cobros - A.S.P.R.O.A."/>

            <div className="space-y-4">
                <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-3">
                    <div>
                        <label className="block text-xs font-medium text-slate-600">Periodo</label>
                        <select
                            value={periodoId}
                            onChange={(e) => {
                                setPeriodoId(e.target.value);
                                filtrar(e.target.value, sectorId, servicio);
                            }}
                            className="mt-1 w-full rounded-lg border-slate-300 text-sm"
                        >
                            {periodos.map((p) => (
                                <option key={p.id} value={p.id}>
                                    Mes {String(p.mes).padStart(2, '0')} / {p.anio}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div>
                        <label className="block text-xs font-medium text-slate-600">Sector</label>
                        <select
                            value={sectorId}
                            onChange={(e) => {
                                setSectorId(e.target.value);
                                filtrar(periodoId, e.target.value, servicio);
                            }}
                            className="mt-1 w-full rounded-lg border-slate-300 text-sm"
                        >
                            {sectores.map((s) => (
                                <option key={s.id} value={s.id}>
                                    {s.orden_recorrido}. {s.nombre}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div>
                        <label className="block text-xs font-medium text-slate-600">Servicio</label>
                        <div className="mt-1 grid grid-cols-2 gap-2">
                            {['LUZ', 'SITIAJE'].map((srv) => (
                                <button
                                    key={srv}
                                    type="button"
                                    onClick={() => {
                                        setServicio(srv);
                                        filtrar(periodoId, sectorId, srv);
                                    }}
                                    className={`rounded-lg py-2 text-xs font-bold ${
                                        servicio === srv ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-600'
                                    }`}
                                >
                                    {srv}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>

                {listaSeleccionada.length > 0 && (
                    <div className="sticky top-16 z-20 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-3 shadow">
                        <div className="text-sm text-emerald-900">
                            Seleccionados: <strong>{listaSeleccionada.length} recibos</strong> • Total a rendir:{' '}
                            <strong className="text-base">Bs. {totalSeleccionado.toFixed(2)}</strong>
                        </div>
                        <button
                            type="button"
                            disabled={enviando}
                            onClick={guardarRendicion}
                            className="rounded-lg bg-emerald-600 px-5 py-2 text-xs font-bold text-white shadow hover:bg-emerald-700 disabled:opacity-50"
                        >
                            {enviando ? 'Registrando...' : 'Confirmar Pagos y Generar Arqueo Diario'}
                        </button>
                    </div>
                )}

                <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                    <div className="overflow-x-auto">
                        <table className="min-w-full divide-y divide-slate-200 text-sm">
                            <thead className="bg-slate-50 text-xs uppercase text-slate-600">
                                <tr>
                                    <th className="px-4 py-3 text-center">Cobrado</th>
                                    <th className="px-4 py-3 text-left">Recibo</th>
                                    <th className="px-4 py-3 text-left">Puesto / Socio</th>
                                    <th className="px-4 py-3 text-right">Monto</th>
                                    <th className="px-4 py-3 text-left">Método y Respaldo QR</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {recibos.map((r) => {
                                    const sel = seleccionados[r.id];
                                    return (
                                        <tr key={r.id} className={r.estado === 'PAGADO' ? 'bg-emerald-50/40' : ''}>
                                            <td className="px-4 py-3 text-center">
                                                {r.estado === 'PAGADO' ? (
                                                    <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-800">
                                                        PAGADO
                                                    </span>
                                                ) : (
                                                    <input
                                                        type="checkbox"
                                                        checked={Boolean(sel)}
                                                        onChange={() => toggleRecibo(r)}
                                                        className="h-4 w-4 rounded border-slate-300 text-emerald-600"
                                                    />
                                                )}
                                            </td>
                                            <td className="whitespace-nowrap px-4 py-3 font-mono text-xs font-bold text-slate-700">
                                                {r.nro_recibo}
                                            </td>
                                            <td className="px-4 py-3">
                                                <span className="font-bold text-slate-900">#{r.snapshot_puesto_numero}</span> —{' '}
                                                <span className="text-slate-700">{r.snapshot_socio_nombre}</span>
                                            </td>
                                            <td className="whitespace-nowrap px-4 py-3 text-right font-semibold">
                                                Bs. {Number(r.monto).toFixed(2)}
                                            </td>
                                            <td className="px-4 py-3">
                                                {r.estado === 'PAGADO' ? (
                                                    <div className="flex items-center gap-2 text-xs text-slate-600">
                                                        <span className="font-semibold">{r.metodo_pago}</span>
                                                        {r.comprobante_qr_path && (
                                                            <a
                                                                href={route('cobranza.recibo.qr', r.id)}
                                                                target="_blank"
                                                                rel="noreferrer"
                                                                className="text-sky-600 underline"
                                                            >
                                                                Ver captura QR
                                                            </a>
                                                        )}
                                                    </div>
                                                ) : sel ? (
                                                    <div className="flex flex-wrap items-center gap-2">
                                                        <select
                                                            value={sel.metodo_pago}
                                                            onChange={(e) => actualizarCampo(r.id, 'metodo_pago', e.target.value)}
                                                            className="rounded border-slate-300 py-1 text-xs"
                                                        >
                                                            <option value="EFECTIVO">Efectivo</option>
                                                            <option value="QR">Transferencia QR</option>
                                                        </select>
                                                        {sel.metodo_pago === 'QR' && (
                                                            <>
                                                                <input
                                                                    type="text"
                                                                    placeholder="N.º Comprobante"
                                                                    value={sel.nro_comprobante_qr}
                                                                    onChange={(e) =>
                                                                        actualizarCampo(r.id, 'nro_comprobante_qr', e.target.value)
                                                                    }
                                                                    className="w-32 rounded border-slate-300 py-1 text-xs"
                                                                />
                                                                <input
                                                                    type="file"
                                                                    accept="image/*"
                                                                    onChange={(e) =>
                                                                        actualizarCampo(r.id, 'comprobante_qr', e.target.files[0])
                                                                    }
                                                                    className="text-xs text-slate-500"
                                                                />
                                                            </>
                                                        )}
                                                    </div>
                                                ) : (
                                                    <span className="text-xs text-slate-400">Pendiente de cobro</span>
                                                )}
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}