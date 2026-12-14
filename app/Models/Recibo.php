<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Recibo extends Model
{
    protected $table = 'recibos';
    protected $guarded = [];

    protected $casts = [
        'impreso' => 'boolean',
        'es_migrado' => 'boolean',
        'fecha_impresion' => 'datetime',
        'fecha_pago' => 'datetime',
        'fecha_anulacion' => 'datetime',
    ];

    public function puesto(): BelongsTo
    {
        return $this->belongsTo(Puesto::class, 'puesto_id');
    }

    public function periodo(): BelongsTo
    {
        return $this->belongsTo(PeriodoCobro::class, 'periodo_id');
    }
}