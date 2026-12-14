<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <title>Lote de Recibos - A.S.P.R.O.A.</title>
    <style>
        @page { margin: 12mm 14mm; }
        body { font-family: Arial, Helvetica, sans-serif; font-size: 11px; color: #1e293b; margin: 0; padding: 0; }
        .hoja { page-break-after: always; }
        .hoja:last-child { page-break-after: auto; }
        .recibo-box {
            border: 2px solid #1d4ed8;
            border-radius: 6px;
            padding: 12px 16px;
            position: relative;
        }
        .header-table { width: 100%; border-collapse: collapse; margin-bottom: 8px; }
        .institucion { font-size: 10px; font-weight: bold; color: #1e3a8a; line-height: 1.3; }
        .sub-inst { font-size: 9px; color: #475569; }
        .titulo-recibo { font-size: 20px; font-weight: bold; color: #1d4ed8; letter-spacing: 2px; text-align: center; }
        .etiqueta-ejemplar {
            display: inline-block;
            background: #eff6ff;
            border: 1px solid #93c5fd;
            color: #1e40af;
            font-size: 9px;
            font-weight: bold;
            padding: 2px 8px;
            border-radius: 3px;
            margin-top: 3px;
        }
        .nro-rojo { font-size: 15px; font-weight: bold; color: #dc2626; font-family: monospace; text-align: right; }
        .grid-fecha { width: 100%; border-collapse: collapse; margin-bottom: 10px; }
        .grid-fecha td, .grid-fecha th { border: 1px solid #1d4ed8; text-align: center; padding: 3px 6px; font-size: 10px; }
        .grid-fecha th { background: #1d4ed8; color: #ffffff; font-size: 8px; }
        .caja-bs { border: 1.5px solid #1d4ed8; border-radius: 4px; padding: 5px 10px; font-size: 13px; font-weight: bold; text-align: right; }
        .fila-dato { margin-bottom: 7px; border-bottom: 1px dotted #64748b; padding-bottom: 2px; }
        .label-dato { font-weight: bold; color: #1e3a8a; display: inline-block; width: 115px; }
        .valor-dato { font-size: 11.5px; color: #0f172a; }
        .footer-firmas { width: 100%; border-collapse: collapse; margin-top: 28px; }
        .footer-firmas td { width: 33%; text-align: center; vertical-align: bottom; font-size: 9px; color: #334155; }
        .linea-firma { border-top: 1px solid #475569; width: 85%; margin: 0 auto 3px auto; }
        .zona-sello {
            border: 1px dashed #94a3b8;
            border-radius: 4px;
            height: 46px;
            width: 90%;
            margin: 0 auto 3px auto;
            font-size: 7.5px;
            color: #94a3b8;
            padding-top: 4px;
        }
        .codigo-verif { font-family: monospace; font-size: 8.5px; color: #64748b; margin-top: 6px; }
        .corte {
            border-top: 1px dashed #64748b;
            margin: 14px 0;
            text-align: center;
            font-size: 8px;
            color: #64748b;
        }
    </style>
</head>
<body>
    @foreach($recibos as $recibo)
        <div class="hoja">
            @foreach(['ORIGINAL - SOCIO', 'COPIA - ADMINISTRACIÓN'] as $ejemplar)
                <div class="recibo-box">
                    <table class="header-table">
                        <tr>
                            <td style="width: 45%;">
                                <div class="institucion">{{ $config->nombre_asociacion ?? 'A.S.P.R.O.A.' }}</div>
                                <div class="sub-inst">{{ $config->personeria_juridica ?? 'R.S. No. 216496' }} • {{ $config->ciudad ?? 'Santa Cruz - Bolivia' }}</div>
                                <div style="margin-top: 4px; font-size: 10px;">
                                    <strong>Sector:</strong> {{ $recibo->snapshot_sector_nombre }} |
                                    <strong>Puesto N.º:</strong> {{ $recibo->snapshot_puesto_numero }}
                                </div>
                            </td>
                            <td style="width: 30%; text-align: center;">
                                <div class="titulo-recibo">RECIBO</div>
                                <div class="etiqueta-ejemplar">{{ $ejemplar }}</div>
                            </td>
                            <td style="width: 25%; text-align: right; vertical-align: top;">
                                <div class="nro-rojo">N.º {{ $recibo->nro_recibo }}</div>
                                <div class="caja-bs" style="margin-top: 6px;">
                                    Bs. {{ number_format($recibo->monto, 2) }}
                                </div>
                            </td>
                        </tr>
                    </table>

                    <table class="grid-fecha" style="width: 240px;">
                        <tr>
                            <th>LUGAR</th>
                            <th>DÍA</th>
                            <th>MES</th>
                            <th>AÑO</th>
                        </tr>
                        <tr>
                            <td>S.C.</td>
                            <td>{{ str_pad($config->dia_generacion ?? 28, 2, '0', STR_PAD_LEFT) }}</td>
                            <td>{{ str_pad($recibo->periodo->mes, 2, '0', STR_PAD_LEFT) }}</td>
                            <td>{{ substr((string) $recibo->periodo->anio, -2) }}</td>
                        </tr>
                    </table>

                    <div class="fila-dato">
                        <span class="label-dato">Recibí de:</span>
                        <span class="valor-dato"><strong>{{ $recibo->snapshot_socio_nombre }}</strong> (CI: {{ $recibo->snapshot_socio_ci }})</span>
                    </div>

                    <div class="fila-dato">
                        <span class="label-dato">La suma de:</span>
                        <span class="valor-dato">{{ $recibo->monto_literal }}</span>
                    </div>

                    <div class="fila-dato">
                        <span class="label-dato">Por concepto de:</span>
                        <span class="valor-dato"><strong>{{ $recibo->concepto_glosa }}</strong></span>
                    </div>

                    <table class="footer-firmas">
                        <tr>
                            <td>
                                <div class="linea-firma"></div>
                                ENTREGUÉ CONFORME
                            </td>
                            <td>
                                <div style="font-size: 11px; font-weight: bold; margin-bottom: 6px;">
                                    Total: Bs. {{ number_format($recibo->monto, 2) }}
                                </div>
                                <div class="codigo-verif">Cód: {{ $recibo->codigo_verificacion }}</div>
                            </td>
                            <td>
                                <div class="zona-sello">SELLO Y FIRMA AUTORIZADA</div>
                                RECIBÍ CONFORME
                            </td>
                        </tr>
                    </table>
                </div>

                @if($loop->first)
                    <div class="corte">---------------------------------------- CORTE AQUÍ ----------------------------------------</div>
                @endif
            @endforeach
        </div>
    @endforeach
</body>
</html>