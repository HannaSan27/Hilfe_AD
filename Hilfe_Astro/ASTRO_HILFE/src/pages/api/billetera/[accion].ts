import type { APIRoute } from 'astro';
import type { RowDataPacket } from 'mysql2';
import { getUsuarioId } from '../../../lib/sesion';
import { pool } from '../../../lib/db';
import {
  solicitarCodigo,
  recargar,
  retirar,
  pagarSolicitud,
  cancelarSolicitud,
} from '../../../lib/billetera';

export const prerender = false;

const STATUS: Record<string, number> = {
  NO_SESION: 401,
  NO_AUTORIZADO: 403,
  ADMIN_NO_EXISTE: 404,
  NO_EXISTE: 404,
  YA_PAGADA: 409,
  YA_CANCELADA: 409,
  NO_PAGABLE: 409,
  MONTO_INVALIDO: 400,
  SALDO_INSUFICIENTE: 400,
  BANCO_INVALIDO: 400,
  NO_CANCELABLE: 409,
  DESTINO_INVALIDO: 400,
  RECARGA_NO_PERMITIDA: 403,
  CODIGO_INVALIDO: 400,
  CODIGO_EXPIRADO: 400,
  DEMASIADOS_INTENTOS: 429,
  ESPERA: 429,
  CORREO_ERROR: 502,
  RUTA_INVALIDA: 404,
};

export const POST: APIRoute = async ({ params, request, cookies }) => {
  const uid = getUsuarioId(cookies);
  if (!uid) {
    return Response.json({ ok: false, error: 'NO_SESION' }, { status: 401 });
  }

  let body: Record<string, unknown> = {};
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    body = {};
  }

  try {
    let res: Record<string, unknown>;

    switch (params.accion) {
      case 'codigo': {
        res = await solicitarCodigo(
          uid,
          String(body.accion ?? 'retirar'),
          Number(body.monto),
          String(body.banco ?? '')
        );
        break;
      }

      case 'recargar': {
        const [usuarios] = await pool.query<RowDataPacket[]>(
          'SELECT Id_Rol FROM usuarios WHERE Id_Usuario = ? LIMIT 1',
          [uid]
        );
        if (Number(usuarios[0]?.Id_Rol) === 1) throw new Error('RECARGA_NO_PERMITIDA');
        res = await recargar(uid, Number(body.monto), String(body.banco ?? ''));
        break;
      }

      case 'retirar': {
        const [usuarios] = await pool.query<RowDataPacket[]>(
          'SELECT Id_Rol FROM usuarios WHERE Id_Usuario = ? LIMIT 1',
          [uid]
        );
        const esAdmin = Number(usuarios[0]?.Id_Rol) === 1;
        res = await retirar(uid, Number(body.monto), {
          esAdmin,
          banco: typeof body.banco === 'string' ? body.banco : undefined,
          ultimos: typeof body.ultimos === 'string' ? body.ultimos : undefined,
          codigo: typeof body.codigo === 'string' ? body.codigo : undefined,
          destino: typeof body.destino === 'string' ? body.destino : undefined,
        });
        break;
      }

      case 'pagar': {
        const pago = await pagarSolicitud(Number(body.solicitudId), uid);
        res = { ...pago, redirect: '/billetera' };
        break;
      }

      case 'cancelar': {
        res = await cancelarSolicitud(Number(body.solicitudId), uid);
        break;
      }

      default:
        return Response.json({ ok: false, error: 'RUTA_INVALIDA' }, { status: 404 });
    }

    return Response.json({ ok: true, ...res });
  } catch (err) {
    const code = err instanceof Error ? err.message : 'ERROR_INTERNO';
    const status = STATUS[code] ?? 500;
    if (status >= 500) {
      console.error(`[api/billetera/${params.accion}]`, err);
    }
    return Response.json({ ok: false, error: code }, { status });
  }
};
