import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, usePage } from '@inertiajs/react';

export default function Dashboard({ resumen }) {
    const { auth, configuracion } = usePage().props;
    const roles = auth?.roles || [];

    const formatoBs = (valor) =>
        `Bs. ${Number(valor || 0).toLocaleString('es-BO', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
        })}`;

    return (
        <AuthenticatedLayout header="Panel General de Administración">
            <Head title="Panel General - A.S.P.R.O.A." />

            <div className="space-y-6">
                {/* Encabezado institucional */}
                <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                    <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
                        <div>
                            <h1 className="text-lg font-bold text-slate-900">
                                {configuracion?.nombre_asociacion}
                            </h1>
                            <p className="mt-0.5 text-sm text-slate-500">
                                {configuracion?.personeria_juridica} • {configuracion?.ciudad}
                            </p>
                        </div>
                        <div className="flex flex-wrap gap-2">
                            <span className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-700">
                                Sitiaje Base: <strong>{formatoBs(configuracion?.monto_sitiaje_mensual)}</strong>
                            </span>
                            <span className="rounded-lg bg-blue-50 px-3 py-1.5 text-xs font-medium text-blue-700">
                                Cobro Luz: <strong>{configuracion?.modo_calculo_luz}</strong>
                            </span>
                            <span className="rounded-lg bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-700">
                                Rol: <strong>{roles.join(', ')}</strong>
                            </span>
                        </div>
                    </div>
                </div>

                {/* Tarjetas de métricas */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                        <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
                            Socios Activos
                        </p>
                        <p className="mt-2 text-2xl font-bold text-slate-900">
                            {resumen?.socios_activos ?? 0}{' '}
                            <span className="text-xs font-normal text-slate-400">/ 390</span>
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                            Distribuidos en {resumen?.sectores_count ?? 0} sectores
                        </p>
                    </div>

                    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                        <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
                            Puestos Habilitados
                        </p>
                        <p className="mt-2 text-2xl font-bold text-slate-900">
                            {resumen?.puestos_activos ?? 0}
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                            Generación mensual cada día {configuracion?.dia_generacion || 28}
                        </p>
                    </div>

                    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                        <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
                            Recaudado Mes Actual
                        </p>
                        <p className="mt-2 text-2xl font-bold text-emerald-600">
                            {formatoBs(resumen?.recaudado_mes)}
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                            Por cobrar este mes: {formatoBs(resumen?.pendiente_mes)}
                        </p>
                    </div>

                    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                        <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
                            Mora Acumulada Total
                        </p>
                        <p className="mt-2 text-2xl font-bold text-rose-600">
                            {formatoBs(resumen?.mora_total)}
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                            Incluye recibos migrados de talonarios
                        </p>
                    </div>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}