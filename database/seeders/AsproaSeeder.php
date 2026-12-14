<?php

namespace Database\Seeders;

use App\Models\ConfiguracionSistema;
use App\Models\Sector;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\Models\Role;
use Spatie\Permission\PermissionRegistrar;

class AsproaSeeder extends Seeder
{
    public function run(): void
    {
        app()[PermissionRegistrar::class]->forgetCachedPermissions();

        // 1. Configuración institucional de A.S.P.R.O.A.
        ConfiguracionSistema::firstOrCreate(
            ['id' => 1],
            [
                'nombre_asociacion' => 'ASOCIACIÓN DE PEQUEÑOS PRODUCTORES AGROPECUARIOS "A.S.P.R.O.A."',
                'personeria_juridica' => 'R.S. No. 216496',
                'ciudad' => 'Santa Cruz - Bolivia',
                'monto_sitiaje_mensual' => 30.00,
                'modo_calculo_luz' => 'TARIFA_FIJA',
                'inventario_electrico_activo' => false,
                'dia_generacion' => 28,
                'max_dias_puesto_cerrado' => 15,
            ]
        );

        // 2. Permisos por módulo
        $permisos = [
            'padron.ver', 'padron.gestionar', 'padron.traspasos', 'padron.desconocer',
            'tarifas.configurar', 'tarifas.acuerdos',
            'cobranza.generar_lote', 'cobranza.imprimir', 'cobranza.registrar_pago', 'cobranza.anular', 'cobranza.migrar',
            'egresos.personal', 'egresos.facturas_luz', 'egresos.oficina',
            'campanas.limpieza',
            'documentos.plantillas', 'documentos.emitir_certificados',
            'actas.ver', 'actas.gestionar', 'actas.entregar_copias',
            'reportes.arqueos', 'reportes.balances', 'auditoria.ver',
        ];

        foreach ($permisos as $permiso) {
            Permission::firstOrCreate(['name' => $permiso]);
        }

        // 3. Roles y asignación estricta
        $rolAdmin = Role::firstOrCreate(['name' => 'Administrador']);
        $rolSecretaria = Role::firstOrCreate(['name' => 'Secretaria']);
        $rolTesoreria = Role::firstOrCreate(['name' => 'Tesoreria']);

        // Administrador: configuración global, acuerdos tarifarios, desconocimiento de socios y auditoría (sin acceso privado a copias de actas)
        $rolAdmin->syncPermissions([
            'padron.ver', 'padron.gestionar', 'padron.traspasos', 'padron.desconocer',
            'tarifas.configurar', 'tarifas.acuerdos',
            'cobranza.anular', 'cobranza.migrar',
            'egresos.personal', 'egresos.facturas_luz', 'egresos.oficina',
            'campanas.limpieza',
            'documentos.plantillas',
            'reportes.arqueos', 'reportes.balances', 'auditoria.ver',
        ]);

        // Secretaria: operación diaria completa + custodia de Libro de Actas
        $rolSecretaria->syncPermissions([
            'padron.ver', 'padron.gestionar', 'padron.traspasos',
            'cobranza.generar_lote', 'cobranza.imprimir', 'cobranza.registrar_pago', 'cobranza.anular', 'cobranza.migrar',
            'egresos.personal', 'egresos.facturas_luz', 'egresos.oficina',
            'campanas.limpieza',
            'documentos.plantillas', 'documentos.emitir_certificados',
            'actas.ver', 'actas.gestionar', 'actas.entregar_copias',
            'reportes.arqueos', 'reportes.balances',
        ]);

        // Tesorería: control financiero, egresos, balances y custodia de Libro de Actas
        $rolTesoreria->syncPermissions([
            'padron.ver',
            'tarifas.acuerdos',
            'egresos.personal', 'egresos.facturas_luz', 'egresos.oficina',
            'campanas.limpieza',
            'actas.ver', 'actas.entregar_copias',
            'reportes.arqueos', 'reportes.balances', 'auditoria.ver',
        ]);

        // 4. Usuarios iniciales de prueba
        $admin = User::firstOrCreate(
            ['email' => 'admin@asproa.bo'],
            ['name' => 'Administrador Directiva', 'password' => Hash::make('Asproa2026*')]
        );
        $admin->assignRole($rolAdmin);

        $secretaria = User::firstOrCreate(
            ['email' => 'secretaria@asproa.bo'],
            ['name' => 'Secretaria A.S.P.R.O.A.', 'password' => Hash::make('Asproa2026*')]
        );
        $secretaria->assignRole($rolSecretaria);

        $tesoreria = User::firstOrCreate(
            ['email' => 'tesoreria@asproa.bo'],
            ['name' => 'Tesorería A.S.P.R.O.A.', 'password' => Hash::make('Asproa2026*')]
        );
        $tesoreria->assignRole($rolTesoreria);

        // 5. Sectores iniciales de recorrido
        $sectores = [
            ['nombre' => 'Sector A', 'descripcion' => 'Sector principal frontal', 'orden_recorrido' => 1],
            ['nombre' => 'Sector B', 'descripcion' => 'Sector central', 'orden_recorrido' => 2],
            ['nombre' => 'Sector C', 'descripcion' => 'Sector posterior', 'orden_recorrido' => 3],
        ];

        foreach ($sectores as $sector) {
            Sector::firstOrCreate(['nombre' => $sector['nombre']], $sector);
        }
    }
}