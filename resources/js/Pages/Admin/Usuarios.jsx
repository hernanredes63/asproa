import { useState } from 'react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, router, useForm, usePage } from '@inertiajs/react';

export default function Usuarios({ usuarios, roles, filtros }) {
    const { auth } = usePage().props;
    const [buscar, setBuscar] = useState(filtros.buscar || '');
    const [rolFiltro, setRolFiltro] = useState(filtros.rol || '');
    const [modalAbierto, setModalAbierto] = useState(false);
    const [editando, setEditando] = useState(null);

    const { data, setData, post, put, processing, errors, reset, clearErrors } = useForm({
        name: '',
        email: '',
        role: roles[0] || '',
        password: '',
        password_confirmation: '',
    });

    const filtrar = (e) => {
        e.preventDefault();
        router.get(route('usuarios.index'), { buscar, rol: rolFiltro }, { preserveState: true, replace: true });
    };

    const abrirNuevo = () => {
        setEditando(null);
        clearErrors();
        reset();
        setData('role', roles[0] || '');
        setModalAbierto(true);
    };

    const abrirEditar = (usuario) => {
        setEditando(usuario);
        clearErrors();
        setData({
            name: usuario.name || '',
            email: usuario.email || '',
            role: usuario.roles?.[0]?.name || roles[0] || '',
            password: '',
            password_confirmation: '',
        });
        setModalAbierto(true);
    };

    const guardar = (e) => {
        e.preventDefault();
        if (editando) {
            put(route('usuarios.update', editando.id), {
                onSuccess: () => {
                    setModalAbierto(false);
                    reset();
                },
            });
        } else {
            post(route('usuarios.store'), {
                onSuccess: () => {
                    setModalAbierto(false);
                    reset();
                },
            });
        }
    };

    const eliminar = (usuario) => {
        if (confirm(`¿Eliminar definitivamente la cuenta de ${usuario.name} (${usuario.email})?`)) {
            router.delete(route('usuarios.destroy', usuario.id));
        }
    };

    return (
        <AuthenticatedLayout header="Gestión de Usuarios y Roles del Sistema">
            <Head title="Usuarios - A.S.P.R.O.A." />

            <div className="space-y-4">
                {/* Barra superior */}
                <div className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center">
                    <form onSubmit={filtrar} className="flex flex-1 flex-wrap gap-2">
                        <input
                            type="text"
                            value={buscar}
                            onChange={(e) => setBuscar(e.target.value)}
                            placeholder="Buscar por nombre o correo..."
                            className="w-full rounded-lg border-slate-300 text-sm sm:w-72"
                        />
                        <select
                            value={rolFiltro}
                            onChange={(e) => setRolFiltro(e.target.value)}
                            className="rounded-lg border-slate-300 text-sm"
                        >
                            <option value="">Todos los roles</option>
                            {roles.map((r) => (
                                <option key={r} value={r}>
                                    {r}
                                </option>
                            ))}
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
                        + Nuevo Usuario
                    </button>
                </div>

                {/* Tabla de usuarios */}
                <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                    <div className="overflow-x-auto">
                        <table className="min-w-full divide-y divide-slate-200 text-sm">
                            <thead className="bg-slate-50 text-xs uppercase text-slate-600">
                                <tr>
                                    <th className="px-4 py-3 text-left">Nombre Completo</th>
                                    <th className="px-4 py-3 text-left">Correo / Usuario</th>
                                    <th className="px-4 py-3 text-center">Rol Asignado</th>
                                    <th className="px-4 py-3 text-left">Fecha Registro</th>
                                    <th className="px-4 py-3 text-right">Acciones</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {usuarios.data.length === 0 ? (
                                    <tr>
                                        <td colSpan="5" className="px-4 py-8 text-center text-slate-400">
                                            No se encontraron usuarios con los filtros actuales.
                                        </td>
                                    </tr>
                                ) : (
                                    usuarios.data.map((u) => {
                                        const rolNombre = u.roles?.[0]?.name || 'Sin rol';
                                        const esActual = Number(auth?.user?.id) === Number(u.id);

                                        return (
                                            <tr key={u.id} className="hover:bg-slate-50">
                                                <td className="px-4 py-3 font-medium text-slate-900">
                                                    {u.name}
                                                    {esActual && (
                                                        <span className="ml-2 rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700">
                                                            Tú
                                                        </span>
                                                    )}
                                                </td>
                                                <td className="px-4 py-3 font-mono text-xs text-slate-600">{u.email}</td>
                                                <td className="whitespace-nowrap px-4 py-3 text-center">
                                                    <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700 ring-1 ring-indigo-600/20">
                                                        {rolNombre}
                                                    </span>
                                                </td>
                                                <td className="whitespace-nowrap px-4 py-3 text-xs text-slate-500">
                                                    {String(u.created_at).slice(0, 10)}
                                                </td>
                                                <td className="whitespace-nowrap px-4 py-3 text-right">
                                                    <div className="inline-flex items-center gap-1.5">
                                                        <button
                                                            type="button"
                                                            onClick={() => abrirEditar(u)}
                                                            title="Editar usuario o cambiar contraseña"
                                                            className="rounded p-1.5 text-amber-600 hover:bg-amber-50"
                                                        >
                                                            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                                                            </svg>
                                                        </button>
                                                        {!esActual && (
                                                            <button
                                                                type="button"
                                                                onClick={() => eliminar(u)}
                                                                title="Eliminar usuario"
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
                                        );
                                    })
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            {/* Modal Crear / Editar Usuario */}
            {modalAbierto && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
                    <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
                        <h3 className="text-base font-bold text-slate-900">
                            {editando ? 'Editar Usuario del Sistema' : 'Registrar Nuevo Usuario'}
                        </h3>

                        <form onSubmit={guardar} className="mt-4 space-y-4">
                            <div>
                                <label className="block text-xs font-medium text-slate-700">Nombre Completo *</label>
                                <input
                                    type="text"
                                    value={data.name}
                                    onChange={(e) => setData('name', e.target.value)}
                                    className="mt-1 w-full rounded-lg border-slate-300 text-sm"
                                    required
                                />
                                {errors.name && <p className="mt-1 text-xs text-rose-600">{errors.name}</p>}
                            </div>

                            <div>
                                <label className="block text-xs font-medium text-slate-700">Correo Electrónico *</label>
                                <input
                                    type="email"
                                    value={data.email}
                                    onChange={(e) => setData('email', e.target.value)}
                                    className="mt-1 w-full rounded-lg border-slate-300 text-sm"
                                    required
                                />
                                {errors.email && <p className="mt-1 text-xs text-rose-600">{errors.email}</p>}
                            </div>

                            <div>
                                <label className="block text-xs font-medium text-slate-700">Rol de Acceso *</label>
                                <select
                                    value={data.role}
                                    onChange={(e) => setData('role', e.target.value)}
                                    className="mt-1 w-full rounded-lg border-slate-300 text-sm"
                                    required
                                >
                                    {roles.map((r) => (
                                        <option key={r} value={r}>
                                            {r}
                                        </option>
                                    ))}
                                </select>
                                {errors.role && <p className="mt-1 text-xs text-rose-600">{errors.role}</p>}
                            </div>

                            <div className="border-t pt-3">
                                <label className="block text-xs font-medium text-slate-700">
                                    {editando ? 'Nueva Contraseña (opcional)' : 'Contraseña *'}
                                </label>
                                <input
                                    type="password"
                                    value={data.password}
                                    onChange={(e) => setData('password', e.target.value)}
                                    placeholder={editando ? 'Dejar vacío para conservar actual' : ''}
                                    className="mt-1 w-full rounded-lg border-slate-300 text-sm"
                                    required={!editando}
                                />
                                {errors.password && <p className="mt-1 text-xs text-rose-600">{errors.password}</p>}
                            </div>

                            <div>
                                <label className="block text-xs font-medium text-slate-700">
                                    Confirmar Contraseña {!editando && '*'}
                                </label>
                                <input
                                    type="password"
                                    value={data.password_confirmation}
                                    onChange={(e) => setData('password_confirmation', e.target.value)}
                                    className="mt-1 w-full rounded-lg border-slate-300 text-sm"
                                    required={!editando}
                                />
                            </div>

                            <div className="flex justify-end gap-2 pt-2">
                                <button
                                    type="button"
                                    onClick={() => setModalAbierto(false)}
                                    className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-medium text-slate-700"
                                >
                                    Cancelar
                                </button>
                                <button
                                    type="submit"
                                    disabled={processing}
                                    className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                                >
                                    {processing ? 'Guardando...' : 'Guardar Usuario'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </AuthenticatedLayout>
    );
}