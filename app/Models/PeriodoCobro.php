<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class PeriodoCobro extends Model
{
    protected $table = 'periodos_cobro';
    protected $guarded = [];

    public function recibos(): HasMany
    {
        return $this->hasMany(Recibo::class, 'periodo_id');
    }
}