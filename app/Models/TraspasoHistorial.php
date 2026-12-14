<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class TraspasoHistorial extends Model
{
    protected $table = 'traspasos_historial';
    protected $guarded = [];

    protected $casts = [
        'fecha_traspaso' => 'date',
    ];

    public function puesto(): BelongsTo
    {
        return $this->belongsTo(Puesto::class, 'puesto_id');
    }

    public function socioAnterior(): BelongsTo
    {
        return $this->belongsTo(Socio::class, 'socio_anterior_id');
    }

    public function socioNuevo(): BelongsTo
    {
        return $this->belongsTo(Socio::class, 'socio_nuevo_id');
    }

    public function usuario(): BelongsTo
    {
        return $this->belongsTo(User::class, 'usuario_id');
    }
}