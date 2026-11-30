import type { APIRoute } from 'astro';
import { verificarFirmaEvento } from '../../../lib/wompi';
import { finalizarRecargaWompi } from '../../../lib/billetera';

export const prerender = false;

export const POST: APIRoute = async ({ request }) => {
    const evento = await request.json().catch(() => null);

    if (!evento || !verificarFirmaEvento(evento)) {
        console.warn('[Wompi Webhook] Firma inválida');
        return new Response('Firma inválida', { status: 401 });
    }

    if (evento.event !== 'transaction.updated') return new Response('OK', { status: 200 });

    const tx = evento.data?.transaction;
    if (!tx?.reference) return new Response('OK', { status: 200 });

    try {
        await finalizarRecargaWompi(tx);
        return new Response('OK', { status: 200 });
    } catch (e: any) {
        if (e.message === 'NO_EXISTE') return new Response('OK', { status: 200 });
        console.error('[Wompi Webhook] Error:', e);
        return new Response('Error interno', { status: 500 });
    }
};