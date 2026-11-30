import type { APIRoute } from 'astro';
import type { RowDataPacket } from 'mysql2';
import { getUsuarioId } from '../../../lib/sesion';
import { pool } from '../../../lib/db';
import { generarReferencia, construirParametrosPago, urlCheckout } from '../../../lib/wompi';

export const prerender = false;

export const POST: APIRoute = async ({ request, cookies }) => {
    const uid = getUsuarioId(cookies);
    if (!uid) return Response.json({ ok: false, error: 'NO_SESION' }, { status: 401 });

    try {
        const body = await request.json().catch(() => ({}));
        const monto = Number(body.monto);

        if (!Number.isFinite(monto) || monto < 1000 || monto > 5_000_000) {
            return Response.json({ ok: false, error: 'MONTO_INVALIDO' }, { status: 400 });
        }

        const [usuarios] = await pool.query<RowDataPacket[]>(
            'SELECT Nombre, Correo, Id_Rol FROM usuarios WHERE Id_Usuario = ? LIMIT 1',
            [uid]
        );
        const usuario = usuarios[0];
        if (!usuario) return Response.json({ ok: false, error: 'NO_SESION' }, { status: 401 });

        // Admin no puede recargar
        if (Number(usuario.Id_Rol) === 1) {
            return Response.json({ ok: false, error: 'RECARGA_NO_PERMITIDA' }, { status: 403 });
        }

        const referencia = generarReferencia('RECARGA', uid);
        const siteUrl = import.meta.env.PUBLIC_SITE_URL ?? 'http://localhost:4321';
        const esLocal = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?/i.test(siteUrl);

        // Wompi/CloudFront WAF bloquea redirect-url cuando apunta a localhost
        const urlRedireccion = esLocal ? undefined : `${siteUrl}/billetera/pago-exitoso`;

        const params = construirParametrosPago({
            montoCOP: monto,
            referencia,
            email: usuario.Correo,
            nombre: usuario.Nombre,
            urlRedireccion,
        });

        await pool.query(
            `INSERT INTO wompi_referencias (user_id, referencia, monto, tipo, estado)
       VALUES (?, ?, ?, 'RECARGA', 'PENDING')`,
            [uid, referencia, monto]
        );

        return Response.json({
            ok: true,
            referencia,
            checkoutUrl: urlCheckout(params),
            widget: {
                currency: params.currency,
                amountInCents: Number(params['amount-in-cents']),
                reference: params.reference,
                publicKey: params['public-key'],
                signature: { integrity: params['signature:integrity'] },
                ...(urlRedireccion ? { redirectUrl: urlRedireccion } : {}),
                customerData: {
                    ...(usuario.Correo ? { email: usuario.Correo } : {}),
                    ...(usuario.Nombre ? { fullName: usuario.Nombre } : {}),
                },
            },
        });
    } catch (e: any) {
        console.error('Error creando pago Wompi:', e);
        return Response.json({ ok: false, error: 'ERROR_INTERNO' }, { status: 500 });
    }
};