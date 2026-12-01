import type { APIRoute } from 'astro';
import { getUsuarioId } from '../../../lib/sesion';
import { consultarTransaccion } from '../../../lib/wompi';
import { finalizarRecargaWompi } from '../../../lib/billetera';

export const prerender = false;

const MENSAJES: Record<string, string> = {
    APPROVED: 'Tu recarga fue procesada exitosamente.',
    PENDING: 'El pago está siendo procesado.',
    DECLINED: 'El pago fue rechazado. Intenta con otro método de pago.',
    VOIDED: 'El pago fue anulado.',
    ERROR: 'El pago no fue aprobado.',
};

export const GET: APIRoute = async ({ url, cookies }) => {
    const uid = getUsuarioId(cookies);
    if (!uid) return Response.json({ ok: false, error: 'NO_SESION' }, { status: 401 });

    const id = url.searchParams.get('id') ?? '';
    if (!id) return Response.json({ ok: false, error: 'PARAMETROS_INVALIDOS' }, { status: 400 });

    try {
        const tx = await consultarTransaccion(id);
        if (!tx) return Response.json({ ok: false, error: 'NO_ENCONTRADA' }, { status: 404 });

        const r = await finalizarRecargaWompi(tx);

        if (r.userId !== uid) return Response.json({ ok: false, error: 'NO_AUTORIZADO' }, { status: 403 });

        return Response.json(
            {
                ok: true,
                estado: r.estado,
                saldo: r.saldo,
                monto: r.monto,
                referencia: tx.reference,
                transaccionId: tx.id,
                metodo: tx.payment_method_type ?? 'WOMPI',
                mensaje: MENSAJES[r.estado] ?? MENSAJES.ERROR,
            },
            { headers: { 'Cache-Control': 'no-store' } }
        );
    } catch (e: any) {
        if (e.message === 'NO_EXISTE') return Response.json({ ok: false, error: 'NO_EXISTE' }, { status: 404 });
        console.error('[Wompi Confirmar] Error:', e);
        return Response.json({ ok: false, error: 'ERROR_INTERNO' }, { status: 500 });
    }
};