import { useState } from 'react';
import { Link, usePage } from '@inertiajs/react';

export default function AuthenticatedLayout({ header, children }) {
    const { auth, configuracion, flash } = usePage().props;
    const user = auth?.user;
    const roles = auth?.roles || [];
    const permissions = auth?.permissions || [];

    const [sidebarOpen, setSidebarOpen] = useState(false);

    const can = (permisoRequerido) => {
        if (!permisoRequerido) return true;
        if (Array.isArray(permisoRequerido)) {
            return permisoRequerido.some((p) => permissions.includes(p));
        }
        return permissions.includes(permisoRequerido);
    };

    const resolveHref = (routeName) => {
        try {
            if (typeof route === 'function' && route().has(routeName)) {
                return { href: route(routeName), enabled: true };
            }
        } catch (e) {
            // Ignora rutas aún no registradas
        }
        return { href: '#', enabled: false };
    };

    const menuSections = [
        {
            titulo: 'Principal',
            items: [
                {
                    label: 'Panel General',
                    route: 'dashboard',
                    permission: null,
                    icon: 'M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6',
                },
            ],
        },
        {
            titulo: '1. Padrón e Infraestructura',
            items: [
                {
                    label: 'Socios y Cédulas (CI)',
                    route: 'socios.index',
                    permission: 'padron.ver',
                    icon: 'M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z',
                },
                {
                    label: 'Puestos y Sectores',
                    route: 'puestos.index',
                    permission: 'padron.ver',
                    icon: 'M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4',
                },
                {
                    label: 'Traspasos de Puestos',
                    route: 'traspasos.index',
                    permission: 'padron.traspasos',
                    icon: 'M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4',
                },
                ...(configuracion?.inventario_electrico_activo
                    ? [
                          {
                              label: 'Inventario Eléctrico',
                              route: 'inventario-electrico.index',
                              permission: 'tarifas.configurar',
                              icon: 'M13 10V3L4 14h7v7l9-11h-7z',
                          },
                      ]
                    : []),
            ],
        },
        {
            titulo: '2. Cobranza Mensual (Día 28)',
            items: [
                {
                    label: 'Lotes: Luz y Sitiaje',
                    route: 'cobranza.lotes',
                    permission: ['cobranza.generar_lote', 'cobranza.imprimir'],
                    icon: 'M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z',
                },
                {
                    label: 'Rendición Cobros y QR',
                    route: 'cobranza.rendicion',
                    permission: 'cobranza.registrar_pago',
                    icon: 'M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z',
                },
                {
                    label: 'Migración Talonarios',
                    route: 'cobranza.migracion',
                    permission: 'cobranza.migrar',
                    icon: 'M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12',
                },
            ],
        },
        {
            titulo: '3. Tesorería y Egresos',
            items: [
                {
                    label: 'Arqueos Diarios',
                    route: 'arqueos.index',
                    permission: 'reportes.arqueos',
                    icon: 'M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z',
                },
                {
                    label: 'Personal Limpieza / Anticipos',
                    route: 'personal-limpieza.index',
                    permission: 'egresos.personal',
                    icon: 'M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z',
                },
                {
                    label: 'Facturas Cooperativa Luz',
                    route: 'facturas-luz.index',
                    permission: 'egresos.facturas_luz',
                    icon: 'M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z',
                },
                {
                    label: 'Gastos Oficina y Refrigerios',
                    route: 'gastos-oficina.index',
                    permission: 'egresos.oficina',
                    icon: 'M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z',
                },
            ],
        },
        {
            titulo: '4. Campañas e Institucional',
            items: [
                {
                    label: 'Limpieza General (6-7m)',
                    route: 'campanas-limpieza.index',
                    permission: 'campanas.limpieza',
                    icon: 'M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z',
                },
                {
                    label: 'Libro de Actas (Privado)',
                    route: 'actas.index',
                    permission: 'actas.ver',
                    icon: 'M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253',
                },
                {
                    label: 'Certificados y Plantillas',
                    route: 'documentos.index',
                    permission: ['documentos.plantillas', 'documentos.emitir_certificados'],
                    icon: 'M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z',
                },
            ],
        },
        {
            titulo: '5. Configuración y Control',
            items: [
                {
                    label: 'Tarifas y Acuerdos',
                    route: 'tarifas.index',
                    permission: ['tarifas.configurar', 'tarifas.acuerdos'],
                    icon: 'M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z',
                },
                {
                    label: 'Balances y Estadísticas',
                    route: 'reportes.balances',
                    permission: 'reportes.balances',
                    icon: 'M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z',
                },

                {
                    label: 'Usuarios y Roles',
                    route: 'usuarios.index',
                    permission: 'usuarios.gestionar',
                    icon: 'M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z',
                },





                {
                    label: 'Bitácora de Auditoría',
                    route: 'auditoria.index',
                    permission: 'auditoria.ver',
                    icon: 'M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z',
                },
            ],
        },
    ];

    const renderSidebarContent = () => (
        <div className="flex h-full flex-col bg-slate-900 text-slate-100">
            {/* Identidad institucional */}
            <div className="border-b border-slate-800 px-4 py-4">
                <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-emerald-600 font-bold text-white shadow">
                        AS
                    </div>
                    <div className="min-w-0">
                        <p className="truncate text-sm font-bold tracking-wide text-white">
                            A.S.P.R.O.A.
                        </p>
                        <p className="truncate text-xs text-slate-400">
                            {configuracion?.personeria_juridica || 'R.S. No. 216496'}
                        </p>
                    </div>
                </div>
            </div>

            {/* Navegación por módulos */}
            <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
                {menuSections.map((section) => {
                    const visibleItems = section.items.filter((item) => can(item.permission));
                    if (visibleItems.length === 0) return null;

                    return (
                        <div key={section.titulo}>
                            <p className="mb-1.5 px-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                                {section.titulo}
                            </p>
                            <div className="space-y-1">
                                {visibleItems.map((item) => {
                                    const { href, enabled } = resolveHref(item.route);
                                    const isActive =
                                        enabled &&
                                        typeof route === 'function' &&
                                        route().current(item.route + '*');

                                    if (!enabled) {
                                        return (
                                            <div
                                                key={item.label}
                                                className="flex cursor-not-allowed items-center justify-between rounded-lg px-2.5 py-2 text-xs text-slate-500"
                                                title="Módulo pendiente de activar rutas"
                                            >
                                                <div className="flex items-center gap-2.5 truncate">
                                                    <svg
                                                        className="h-4 w-4 shrink-0 text-slate-600"
                                                        fill="none"
                                                        viewBox="0 0 24 24"
                                                        stroke="currentColor"
                                                    >
                                                        <path
                                                            strokeLinecap="round"
                                                            strokeLinejoin="round"
                                                            strokeWidth={1.8}
                                                            d={item.icon}
                                                        />
                                                    </svg>
                                                    <span className="truncate">{item.label}</span>
                                                </div>
                                                <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-slate-400">
                                                    Pend.
                                                </span>
                                            </div>
                                        );
                                    }

                                    return (
                                        <Link
                                            key={item.label}
                                            href={href}
                                            className={`flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium transition ${
                                                isActive
                                                    ? 'bg-emerald-600 text-white shadow-sm'
                                                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                                            }`}
                                        >
                                            <svg
                                                className={`h-4 w-4 shrink-0 ${
                                                    isActive ? 'text-white' : 'text-slate-400'
                                                }`}
                                                fill="none"
                                                viewBox="0 0 24 24"
                                                stroke="currentColor"
                                            >
                                                <path
                                                    strokeLinecap="round"
                                                    strokeLinejoin="round"
                                                    strokeWidth={1.8}
                                                    d={item.icon}
                                                />
                                            </svg>
                                            <span className="truncate">{item.label}</span>
                                        </Link>
                                    );
                                })}
                            </div>
                        </div>
                    );
                })}
            </nav>

            {/* Usuario y cierre de sesión */}
            <div className="border-t border-slate-800 p-3">
                <div className="mb-2 flex items-center justify-between rounded-lg bg-slate-800/70 px-3 py-2">
                    <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-white">{user?.name}</p>
                        <p className="truncate text-[11px] text-emerald-400">
                            {roles.join(', ') || 'Sin rol'}
                        </p>
                    </div>
                </div>
                <div className="flex gap-2">
                    <Link
                        href={route('profile.edit')}
                        className="flex-1 rounded-md bg-slate-800 px-2.5 py-1.5 text-center text-xs text-slate-300 hover:bg-slate-700 hover:text-white"
                    >
                        Perfil
                    </Link>
                    <Link
                        href={route('logout')}
                        method="post"
                        as="button"
                        className="flex-1 rounded-md bg-rose-900/60 px-2.5 py-1.5 text-center text-xs text-rose-200 hover:bg-rose-800 hover:text-white"
                    >
                        Salir
                    </Link>
                </div>
            </div>
        </div>
    );

    return (
        <div className="flex min-h-screen bg-slate-100">
            {/* Sidebar escritorio */}
            <aside className="hidden w-64 shrink-0 lg:block">{renderSidebarContent()}</aside>

            {/* Drawer móvil */}
            {sidebarOpen && (
                <div className="fixed inset-0 z-50 flex lg:hidden">
                    <div
                        className="fixed inset-0 bg-slate-900/60"
                        onClick={() => setSidebarOpen(false)}
                    />
                    <div className="relative flex w-64 max-w-xs flex-1 flex-col">
                        {renderSidebarContent()}
                    </div>
                </div>
            )}

            {/* Contenido principal */}
            <div className="flex min-w-0 flex-1 flex-col">
                <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-slate-200 bg-white px-4 shadow-sm sm:px-6">
                    <div className="flex items-center gap-3">
                        <button
                            type="button"
                            onClick={() => setSidebarOpen(true)}
                            className="rounded-md p-1.5 text-slate-600 hover:bg-slate-100 lg:hidden"
                            aria-label="Abrir menú"
                        >
                            <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2}
                                    d="M4 6h16M4 12h16M4 18h16"
                                />
                            </svg>
                        </button>
                        <div className="text-base font-semibold text-slate-800">{header}</div>
                    </div>

                    <div className="hidden items-center gap-3 sm:flex">
                        <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700 ring-1 ring-emerald-600/20">
                            {configuracion?.ciudad || 'Santa Cruz - Bolivia'}
                        </span>
                    </div>
                </header>

                <main className="flex-1 p-4 sm:p-6">
                    {flash?.success && (
                        <div className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
                            {flash.success}
                        </div>
                    )}
                    {flash?.error && (
                        <div className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
                            {flash.error}
                        </div>
                    )}

                    {children}
                </main>
            </div>
        </div>
    );
}