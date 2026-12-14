<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AuditoriaLog;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;
use Inertia\Inertia;
use Inertia\Response;
use Spatie\Permission\Models\Role;

class UsuarioController extends Controller
{
    public function index(Request $request): Response
    {
        $buscar = $request->input('buscar');
        $rolFiltro = $request->input('rol');

        $usuarios = User::with('roles')
            ->when($buscar, function ($q) use ($buscar) {
                $q->where(function ($sub) use ($buscar) {
                    $sub->where('name', 'ilike', "%{$buscar}%")
                        ->orWhere('email', 'ilike', "%{$buscar}%");
                });
            })
            ->when($rolFiltro, fn ($q) => $q->role($rolFiltro))
            ->orderBy('name')
            ->paginate(20)
            ->withQueryString();

        return Inertia::render('Admin/Usuarios', [
            'usuarios' => $usuarios,
            'roles' => Role::orderBy('name')->pluck('name'),
            'filtros' => [
                'buscar' => $buscar ?? '',
                'rol' => $rolFiltro ?? '',
            ],
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'string', 'lowercase', 'email', 'max:255', 'unique:users,email'],
            'password' => ['required', 'confirmed', Password::defaults()],
            'role' => ['required', 'string', 'exists:roles,name'],
        ]);

        $usuario = User::create([
            'name' => $data['name'],
            'email' => $data['email'],
            'password' => Hash::make($data['password']),
        ]);

        $usuario->syncRoles([$data['role']]);

        AuditoriaLog::create([
            'usuario_id' => $request->user()->id,
            'accion' => 'CREAR_USUARIO',
            'tabla_afectada' => 'users',
            'registro_id' => $usuario->id,
            'motivo_obligatorio' => "Alta de usuario {$usuario->email} con rol {$data['role']}",
            'datos_anteriores' => null,
            'datos_nuevos' => ['id' => $usuario->id, 'name' => $usuario->name, 'email' => $usuario->email, 'role' => $data['role']],
            'ip_address' => $request->ip(),
        ]);

        return back()->with('success', 'Usuario creado y rol asignado correctamente.');
    }

    public function update(Request $request, User $usuario): RedirectResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'string', 'lowercase', 'email', 'max:255', Rule::unique('users', 'email')->ignore($usuario->id)],
            'password' => ['nullable', 'confirmed', Password::defaults()],
            'role' => ['required', 'string', 'exists:roles,name'],
        ]);

        $anterior = [
            'name' => $usuario->name,
            'email' => $usuario->email,
            'roles' => $usuario->getRoleNames()->toArray(),
        ];

        $campos = [
            'name' => $data['name'],
            'email' => $data['email'],
        ];

        if (!empty($data['password'])) {
            $campos['password'] = Hash::make($data['password']);
        }

        $usuario->update($campos);
        $usuario->syncRoles([$data['role']]);

        AuditoriaLog::create([
            'usuario_id' => $request->user()->id,
            'accion' => 'ACTUALIZAR_USUARIO',
            'tabla_afectada' => 'users',
            'registro_id' => $usuario->id,
            'motivo_obligatorio' => "Actualización de datos/rol de {$usuario->email}",
            'datos_anteriores' => $anterior,
            'datos_nuevos' => ['name' => $usuario->name, 'email' => $usuario->email, 'role' => $data['role']],
            'ip_address' => $request->ip(),
        ]);

        return back()->with('success', 'Datos del usuario actualizados.');
    }

    public function destroy(Request $request, User $usuario): RedirectResponse
    {
        if ($usuario->id === $request->user()->id) {
            return back()->with('error', 'No puedes eliminar tu propio usuario con la sesión activa.');
        }

        $anterior = [
            'id' => $usuario->id,
            'name' => $usuario->name,
            'email' => $usuario->email,
            'roles' => $usuario->getRoleNames()->toArray(),
        ];

        AuditoriaLog::create([
            'usuario_id' => $request->user()->id,
            'accion' => 'ELIMINAR_USUARIO',
            'tabla_afectada' => 'users',
            'registro_id' => $usuario->id,
            'motivo_obligatorio' => "Eliminación de cuenta {$usuario->email}",
            'datos_anteriores' => $anterior,
            'datos_nuevos' => null,
            'ip_address' => $request->ip(),
        ]);

        $usuario->delete();

        return back()->with('success', 'Usuario eliminado del sistema.');
    }
}