<<<<<<< HEAD
import { randomInt, createHmac, timingSafeEqual } from 'node:crypto';
import type { RowDataPacket, ResultSetHeader } from 'mysql2';
=======
import type { ResultSetHeader, RowDataPacket } from 'mysql2';
>>>>>>> origin/develop
import type { PoolConnection } from 'mysql2/promise';
import { createHash, randomInt, timingSafeEqual } from 'node:crypto';
import { pool } from './db';
<<<<<<< HEAD
import { enviarCodigo, enviarConfirmacionRecarga } from './correo';
=======
import { enviarCodigo, enviarConfirmacionRecarga, enviarConfirmacionRetiro } from './correo';

type Tipo = 'deposit' | 'withdraw' | 'payment' | 'refund';
>>>>>>> origin/develop

const FEE_CLIENTE = 0.05;
const FEE_TRABAJADOR = 0.05;
const MAX_RECARGA = 5_000_000;
const BANCOS = ['Bancolombia', 'Davivienda', 'Banco de Bogotá', 'BBVA', 'Nequi', 'Daviplata'];
<<<<<<< HEAD
const MAX_RECARGA = 5_000_000;
=======
const CODE_SECRET = import.meta.env.CODE_SECRET ?? 'dev-secret';
>>>>>>> origin/develop

const r2 = (n: number) => Math.round(n * 100) / 100;
const hashCodigo = (userId: number, codigo: string) =>
  createHash('sha256').update(`${userId}:${codigo}:${CODE_SECRET}`).digest('hex');
const enmascarar = (correo: string) => {
  const [u, d] = correo.split('@');
  if (!d) return correo;
  return `${u.slice(0, 2)}${'•'.repeat(Math.max(2, u.length - 2))}@${d}`;
};

const SECRET = import.meta.env.CODE_SECRET ?? 'cambia-este-secreto-en-el-env';

const hashCodigo = (userId: number, codigo: string) =>
  createHmac('sha256', SECRET).update(`${userId}:${codigo}`).digest('hex');

const enmascarar = (c: string) => {
  const [u, d] = c.split('@');
  return `${u.slice(0, 2)}${'*'.repeat(Math.max(u.length - 2, 1))}@${d}`;
};

/* ---------- helpers ---------- */
async function conTransaccion<T>(fn: (conn: PoolConnection) => Promise<T>): Promise<T> {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const res = await fn(conn);
    await conn.commit();
    return res;
  } catch (e) {
    await conn.rollback();
    throw e;
  } finally {
    conn.release();
  }
}

async function walletId(conn: PoolConnection, userId: number): Promise<number> {
  await conn.query('INSERT IGNORE INTO wallets (user_id) VALUES (?)', [userId]);
  const [rows] = await conn.query<RowDataPacket[]>(
    'SELECT id FROM wallets WHERE user_id = ? FOR UPDATE', [userId]
  );
  return rows[0].id as number;
}

async function saldoDe(conn: PoolConnection, userId: number): Promise<number> {
  const wid = await walletId(conn, userId);
  const [rows] = await conn.query<RowDataPacket[]>('SELECT balance FROM wallets WHERE id = ?', [wid]);
  return Number(rows[0].balance);
}

async function mover(
  conn: PoolConnection,
  userId: number,
  tipo: Tipo,
  monto: number,
  descripcion: string,
  solicitudId: number | null = null
) {
  const wid = await walletId(conn, userId);
  const signo = tipo === 'deposit' || tipo === 'refund' ? 1 : -1;
  await conn.query(
    `INSERT INTO transactions (wallet_id, solicitud_id, type, amount, description, status)
     VALUES (?, ?, ?, ?, ?, 'completed')`,
    [wid, solicitudId, tipo, monto, descripcion]
  );
  await conn.query('UPDATE wallets SET balance = balance + ? WHERE id = ?', [signo * monto, wid]);
}

/* ---------- lectura ---------- */
export async function obtenerBilletera(userId: number, limite = 20) {
  await pool.query('INSERT IGNORE INTO wallets (user_id) VALUES (?)', [userId]);

  const [walletRows] = await pool.query<RowDataPacket[]>(
    'SELECT id, balance FROM wallets WHERE user_id = ?', [userId]
  );
  const wallet = walletRows[0];

  const [movs] = await pool.query<RowDataPacket[]>(
    `SELECT id, type, amount, description, status, created_at
       FROM transactions WHERE wallet_id = ?
      ORDER BY created_at DESC, id DESC LIMIT ?`,
    [wallet.id, limite]
  );
  return { saldo: Number(wallet.balance), movimientos: movs };
}

/* ---------- recarga con Wompi ---------- */
// La referencia la crea /api/wompi/crear-pago (tabla wompi_referencias).
// Aquí solo se acredita, y se hace UNA sola vez aunque lleguen webhook + redirección.
const ESTADOS_FINALES = ['APPROVED', 'DECLINED', 'VOIDED', 'ERROR'];

export async function acreditarRecargaWompi(
  referencia: string,
  wompiId: string,
  status: string,
  amountInCents: number
) {
  return conTransaccion(async (conn) => {
    const [rows] = await conn.query<RowDataPacket[]>(
      `SELECT id, user_id, monto, estado FROM wompi_referencias
        WHERE referencia = ? AND tipo = 'RECARGA' FOR UPDATE`,
      [referencia]
    );
    const r = rows[0];
    if (!r) throw new Error('NO_EXISTE');

    const base = {
      userId: Number(r.user_id),
      monto: Number(r.monto),
      estado: String(r.estado),
      nuevo: false,
    };

    // Ya procesada: no se acredita de nuevo
    if (r.estado !== 'PENDING') return base;

    // El monto que reporta Wompi debe coincidir con el que registramos
    if (Math.round(base.monto * 100) !== Number(amountInCents)) throw new Error('MONTO_INVALIDO');

    // Todavía no es final (ej. Nequi esperando aprobación)
    if (!ESTADOS_FINALES.includes(status)) return base;

    if (status === 'APPROVED') {
      await mover(conn, base.userId, 'deposit', base.monto, 'Recarga vía Wompi');
    }
    await conn.query(
      'UPDATE wompi_referencias SET estado = ?, wompi_id = ?, updated_at = NOW() WHERE id = ?',
      [status, wompiId, r.id]
    );
    return { ...base, estado: status, nuevo: status === 'APPROVED' };
  });
}

// Acredita + envía el correo (solo la primera vez). Lo usan el webhook y /confirmar.
export async function finalizarRecargaWompi(tx: {
  id: string;
  reference: string;
  status: string;
  amount_in_cents: number;
  payment_method_type?: string;
}) {
  const r = await acreditarRecargaWompi(tx.reference, tx.id, tx.status, tx.amount_in_cents);
  const { saldo } = await obtenerBilletera(r.userId, 1);

  if (r.nuevo) {
    try {
      const [u] = await pool.query<RowDataPacket[]>(
        'SELECT Nombre, Correo FROM usuarios WHERE Id_Usuario = ? LIMIT 1', [r.userId]
      );
      if (u[0]?.Correo) {
        await enviarConfirmacionRecarga({
          para: u[0].Correo,
          nombre: u[0].Nombre ?? '',
          monto: r.monto,
          referencia: tx.reference,
          metodo: tx.payment_method_type ?? 'WOMPI',
          saldoNuevo: saldo,
          fecha: new Date(),
        });
      }
    } catch (e) {
      console.error('[correo recarga]', e); // un fallo del correo no debe deshacer la recarga
    }
  }
  return { ...r, saldo };
}

/* ---------- recarga de demostración (fallback) ---------- */
export async function recargar(userId: number, monto: number, banco: string) {
  if (!Number.isFinite(monto) || monto <= 0 || monto > MAX_RECARGA) throw new Error('MONTO_INVALIDO');
  if (!BANCOS.includes(banco)) throw new Error('BANCO_INVALIDO');

  return conTransaccion(async (conn) => {
    await mover(conn, userId, 'deposit', monto, `Recarga simulada · ${banco}`);
    return { monto, simulada: true };
  });
}

/* ---------- verificación por código (solo retiros) ---------- */
export async function solicitarCodigo(userId: number, accion: string, monto: number, banco: string) {
  if (accion !== 'retirar') throw new Error('RUTA_INVALIDA');
  if (!Number.isFinite(monto) || monto <= 0) throw new Error('MONTO_INVALIDO');
  if (!BANCOS.includes(banco)) throw new Error('BANCO_INVALIDO');

  const [w] = await pool.query<RowDataPacket[]>(
    'SELECT balance FROM wallets WHERE user_id = ?', [userId]
  );
  if (!w[0] || Number(w[0].balance) < monto) throw new Error('SALDO_INSUFICIENTE');

  const [reciente] = await pool.query<RowDataPacket[]>(
    'SELECT id FROM codigos_verificacion WHERE user_id = ? AND created_at > (NOW() - INTERVAL 60 SECOND) LIMIT 1',
    [userId]
  );
  if (reciente.length) throw new Error('ESPERA');

  const [u] = await pool.query<RowDataPacket[]>(
    'SELECT Correo, Nombre FROM usuarios WHERE Id_Usuario = ?', [userId]
  );
  if (!u[0]?.Correo) throw new Error('NO_EXISTE');

  const codigo = String(randomInt(100000, 1000000));
  await pool.query('UPDATE codigos_verificacion SET usado = 1 WHERE user_id = ? AND usado = 0', [userId]);
  await pool.query(
    `INSERT INTO codigos_verificacion (user_id, accion, monto, banco, codigo_hash, expira_at)
     VALUES (?, ?, ?, ?, ?, NOW() + INTERVAL 10 MINUTE)`,
    [userId, accion, monto, banco, hashCodigo(userId, codigo)]
  );

  await enviarCodigo(u[0].Correo, u[0].Nombre ?? '', codigo, accion, monto);
  return { correo: enmascarar(u[0].Correo) };
}

async function consumirCodigo(
  userId: number,
  accion: string,
  monto: number,
  banco: string,
  codigo?: string
) {
  if (!codigo || !/^\d{6}$/.test(codigo)) throw new Error('CODIGO_INVALIDO');

  const [rows] = await pool.query<RowDataPacket[]>(
    `SELECT id, codigo_hash, intentos, monto, banco, (expira_at < NOW()) AS vencido
       FROM codigos_verificacion
      WHERE user_id = ? AND accion = ? AND usado = 0
      ORDER BY id DESC LIMIT 1`,
    [userId, accion]
  );
  const c = rows[0];
  if (!c) throw new Error('CODIGO_INVALIDO');
  if (c.vencido) throw new Error('CODIGO_EXPIRADO');
  if (c.intentos >= 5) throw new Error('DEMASIADOS_INTENTOS');

  const mismoPedido = Number(c.monto) === monto && (c.banco ?? '') === banco;
  const a = Buffer.from(hashCodigo(userId, codigo));
  const b = Buffer.from(String(c.codigo_hash));
  const correcto = a.length === b.length && timingSafeEqual(a, b);

  if (!mismoPedido || !correcto) {
    await pool.query('UPDATE codigos_verificacion SET intentos = intentos + 1 WHERE id = ?', [c.id]);
    throw new Error('CODIGO_INVALIDO');
  }

  const [r] = await pool.query<ResultSetHeader>(
    'UPDATE codigos_verificacion SET usado = 1 WHERE id = ? AND usado = 0', [c.id]
  );
  if (r.affectedRows !== 1) throw new Error('CODIGO_INVALIDO');
}

<<<<<<< HEAD
/* ---------- retiro (simulado, con código) ---------- */
export async function retirar(
  userId: number,
  monto: number,
  banco: string,
  ultimos?: string,
  codigo?: string
) {
  if (!Number.isFinite(monto) || monto <= 0) throw new Error('MONTO_INVALIDO');
  if (!BANCOS.includes(banco)) throw new Error('BANCO_INVALIDO');
  await consumirCodigo(userId, 'retirar', monto, banco, codigo);

  const fin = ultimos && /^\d{4}$/.test(ultimos) ? ` ····${ultimos}` : '';
  return conTransaccion(async (conn) => {
=======
/* ---------- recarga de demostración (respaldo) / retiro ---------- */
export async function recargar(userId: number, monto: number, banco: string) {
  if (!Number.isFinite(monto) || monto <= 0 || monto > MAX_RECARGA) throw new Error('MONTO_INVALIDO');
  if (!BANCOS.includes(banco)) throw new Error('BANCO_INVALIDO');

  return conTransaccion(async (conn) => {
    await mover(conn, userId, 'deposit', monto, `Recarga simulada · ${banco}`);
    return { monto, simulada: true };
  });
}

export async function retirar(
  userId: number,
  monto: number,
  opciones: {
    esAdmin?: boolean;
    banco?: string;
    ultimos?: string;
    codigo?: string;
    destino?: string;
  } | string
) {
  if (!Number.isFinite(monto) || monto <= 0) throw new Error('MONTO_INVALIDO');

  const opts = typeof opciones === 'string' ? { destino: opciones } : (opciones ?? {});
  let destinoVisible = '';

  if (opts.esAdmin && opts.destino && !opts.codigo) {
    const destinoLimpio = String(opts.destino).trim();
    if (destinoLimpio.length < 4 || destinoLimpio.length > 120 || !/^[\p{L}\p{N}._@+\- ]+$/u.test(destinoLimpio)) {
      throw new Error('DESTINO_INVALIDO');
    }
    destinoVisible = destinoLimpio.length > 4 ? `••••${destinoLimpio.slice(-4)}` : destinoLimpio;
  } else {
    const banco = String(opts.banco ?? '');
    if (!BANCOS.includes(banco)) throw new Error('BANCO_INVALIDO');
    await consumirCodigo(userId, 'retirar', monto, banco, opts.codigo);
    const ultimos = String(opts.ultimos ?? '').replace(/\D/g, '').slice(-4);
    destinoVisible = ultimos ? `${banco} ·•••${ultimos}` : banco;
  }

  const resultado = await conTransaccion(async (conn) => {
>>>>>>> origin/develop
    if ((await saldoDe(conn, userId)) < monto) throw new Error('SALDO_INSUFICIENTE');
    await mover(conn, userId, 'withdraw', monto, `Retiro a ${banco}${fin}`);
    return { monto, simulada: true };
  });

  try {
    const [u] = await pool.query<RowDataPacket[]>(
      'SELECT Nombre, Correo FROM usuarios WHERE Id_Usuario = ? LIMIT 1',
      [userId]
    );
    const { saldo } = await obtenerBilletera(userId, 1);
    if (u[0]?.Correo) {
      await enviarConfirmacionRetiro({
        para: u[0].Correo,
        nombre: u[0].Nombre ?? '',
        monto,
        destino: destinoVisible,
        saldoNuevo: saldo,
        fecha: new Date(),
      });
    }
  } catch (e) {
    console.error('[correo retiro]', e);
  }

  return resultado;
}

/* ---------- comisión de la plataforma en la billetera administradora ---------- */
async function adminPrincipal(conn: PoolConnection): Promise<number> {
  const [rows] = await conn.query<RowDataPacket[]>(
    'SELECT Id_Usuario FROM usuarios WHERE Id_Rol = 1 ORDER BY Id_Usuario ASC LIMIT 1'
  );
  if (!rows[0]) throw new Error('ADMIN_NO_EXISTE');
  return Number(rows[0].Id_Usuario);
}

/** Acredita una sola vez la comisión de los servicios ya finalizados. */
export async function sincronizarComisionesAdmin(adminId: number) {
  return conTransaccion(async (conn) => {
    const principal = await adminPrincipal(conn);
    if (principal !== adminId) throw new Error('NO_AUTORIZADO');

    const [solicitudes] = await conn.query<RowDataPacket[]>(
      `SELECT s.Id_Solicitud, s.Id_Cliente, s.Id_Trabajador
         FROM solicitudes s
        WHERE s.Estado_Solicitudes = 'finalizado'
        ORDER BY s.Id_Solicitud ASC`
    );

    for (const item of solicitudes) {
      const [bloqueadas] = await conn.query<RowDataPacket[]>(
        "SELECT Id_Solicitud FROM solicitudes WHERE Id_Solicitud = ? AND Estado_Solicitudes = 'finalizado' FOR UPDATE",
        [item.Id_Solicitud]
      );
      if (!bloqueadas.length) continue;

      const [existentes] = await conn.query<RowDataPacket[]>(
        `SELECT id FROM transactions
          WHERE wallet_id = (SELECT id FROM wallets WHERE user_id = ?)
            AND solicitud_id = ? AND type = 'deposit'
            AND description = 'Comisión de plataforma por servicio'
          LIMIT 1 FOR UPDATE`,
        [adminId, item.Id_Solicitud]
      );
      if (existentes.length) continue;

      const [totales] = await conn.query<RowDataPacket[]>(
        `SELECT
            COALESCE(SUM(CASE WHEN w.user_id = ? AND t.type = 'payment' THEN t.amount ELSE 0 END), 0) AS pagosCliente,
            COALESCE(SUM(CASE WHEN w.user_id = ? AND t.type = 'refund' THEN t.amount ELSE 0 END), 0) AS reembolsos,
            COALESCE(SUM(CASE WHEN w.user_id = ? AND t.type = 'deposit' AND t.description LIKE 'Pago por:%' THEN t.amount ELSE 0 END), 0) AS pagoTrabajador
           FROM transactions t
           JOIN wallets w ON w.id = t.wallet_id
          WHERE t.solicitud_id = ?`,
        [item.Id_Cliente, item.Id_Cliente, item.Id_Trabajador, item.Id_Solicitud]
      );
      const pagosNetosCliente = Math.max(0, Number(totales[0]?.pagosCliente || 0) - Number(totales[0]?.reembolsos || 0));
      const comision = r2(
        pagosNetosCliente * FEE_CLIENTE / (1 + FEE_CLIENTE) +
        Number(totales[0]?.pagoTrabajador || 0) * FEE_TRABAJADOR / (1 - FEE_TRABAJADOR)
      );
      if (comision > 0) {
        await mover(conn, adminId, 'deposit', comision, 'Comisión de plataforma por servicio', Number(item.Id_Solicitud));
      }
    }

    return saldoDe(conn, adminId);
  });
}

/* ---------- pago de un servicio ---------- */
export async function pagarSolicitud(solicitudId: number, clienteId: number) {
  return conTransaccion(async (conn) => {
    const [rows] = await conn.query<RowDataPacket[]>(
      `SELECT s.Id_Cliente, s.Id_Trabajador, s.Estado_Solicitudes, sv.Precio, sv.Titulo
         FROM solicitudes s JOIN servicios sv ON sv.Id_Servicio = s.Id_Servicio
        WHERE s.Id_Solicitud = ? FOR UPDATE`,
      [solicitudId]
    );
    const sol = rows[0];
    if (!sol) throw new Error('NO_EXISTE');
    if (sol.Estado_Solicitudes !== 'trabajo_realizado') throw new Error('NO_PAGABLE');
    if (Number(sol.Id_Cliente) !== clienteId) throw new Error('NO_AUTORIZADO');

    const precio = Number(sol.Precio);
    const totalCliente = r2(precio * (1 + FEE_CLIENTE));
    const netoTrabajador = r2(precio * (1 - FEE_TRABAJADOR));
    const [pagos] = await conn.query<RowDataPacket[]>(
      "SELECT COALESCE(SUM(amount), 0) AS abonado FROM transactions WHERE solicitud_id = ? AND type = 'payment'",
      [solicitudId]
    );
    const abonado = Math.min(totalCliente, Number(pagos[0]?.abonado || 0));
    const saldoPendiente = r2(Math.max(0, totalCliente - abonado));

    if ((await saldoDe(conn, clienteId)) < saldoPendiente) throw new Error('SALDO_INSUFICIENTE');
    if (saldoPendiente > 0) {
      await mover(conn, clienteId, 'payment', saldoPendiente, `Saldo final: ${sol.Titulo} (incluye 5% Hilf'e)`, solicitudId);
    }
    await mover(conn, sol.Id_Trabajador, 'deposit', netoTrabajador, `Pago por: ${sol.Titulo} (−5% Hilf'e)`, solicitudId);
    const idAdmin = await adminPrincipal(conn);
    const comisionHilfe = r2(totalCliente - netoTrabajador);
    if (comisionHilfe > 0) {
      await mover(conn, idAdmin, 'deposit', comisionHilfe, 'Comisión de plataforma por servicio', solicitudId);
    }
    await conn.query(
      "UPDATE solicitudes SET Estado_Solicitudes = 'finalizado' WHERE Id_Solicitud = ?",
      [solicitudId]
    );
    return { totalCliente, abonado, saldoPendiente, netoTrabajador, comisionHilfe };
  });
}

/* ---------- cancelación: reembolso al cliente ---------- */
const CANCELABLES = ['pendiente', 'aceptado', 'en_proceso', 'rumbo_a_ubicacion'];

export async function cancelarSolicitud(solicitudId: number, usuarioId: number) {
  return conTransaccion(async (conn) => {
    const [rows] = await conn.query<RowDataPacket[]>(
      `SELECT s.Id_Cliente, s.Id_Trabajador, s.Estado_Solicitudes, sv.Precio, sv.Titulo
         FROM solicitudes s JOIN servicios sv ON sv.Id_Servicio = s.Id_Servicio
        WHERE s.Id_Solicitud = ? FOR UPDATE`, [solicitudId]
    );
    const sol = rows[0];
    if (!sol) throw new Error('NO_EXISTE');
    if (usuarioId !== sol.Id_Cliente && usuarioId !== sol.Id_Trabajador) throw new Error('NO_AUTORIZADO');

    if (sol.Estado_Solicitudes === 'rechazado') throw new Error('YA_CANCELADA');
    if (!CANCELABLES.includes(sol.Estado_Solicitudes)) throw new Error('NO_CANCELABLE');

    const [txs] = await conn.query<RowDataPacket[]>(
      'SELECT type, amount FROM transactions WHERE solicitud_id = ?', [solicitudId]
    );
    if (txs.some(t => t.type === 'refund')) throw new Error('YA_CANCELADA');

    const reembolso = r2(txs.filter(t => t.type === 'payment').reduce((suma, t) => suma + Number(t.amount), 0));
    if (reembolso > 0) {
      await mover(conn, sol.Id_Cliente, 'refund', reembolso, `Reembolso del abono por cancelación: ${sol.Titulo}`, solicitudId);
    }

    await conn.query(
      "UPDATE solicitudes SET Estado_Solicitudes = 'rechazado' WHERE Id_Solicitud = ?",
      [solicitudId]
    );

    return { reembolso };
  });
}

/* ---------- servicios pendientes de pago (cliente) ---------- */
export async function obtenerPendientesPago(clienteId: number) {
  const [rows] = await pool.query<RowDataPacket[]>(
    `SELECT s.Id_Solicitud, sv.Titulo, sv.Precio, u.Nombre AS Trabajador,
            COALESCE((SELECT SUM(t.amount) FROM transactions t
                       JOIN wallets w ON w.id = t.wallet_id
                      WHERE w.user_id = s.Id_Cliente AND t.solicitud_id = s.Id_Solicitud
                        AND t.type = 'payment'), 0) AS Abonado
       FROM solicitudes s
       JOIN servicios sv ON sv.Id_Servicio = s.Id_Servicio
       JOIN usuarios u ON u.Id_Usuario = s.Id_Trabajador
      WHERE s.Id_Cliente = ? AND s.Estado_Solicitudes = 'trabajo_realizado'
      ORDER BY s.Id_Solicitud DESC`,
    [clienteId]
  );
  return rows.map((r) => {
    const total = r2(Number(r.Precio) * (1 + FEE_CLIENTE));
    const abonado = Math.min(total, Number(r.Abonado || 0));
    return {
      id: r.Id_Solicitud as number,
      titulo: (r.Titulo ?? 'Servicio') as string,
      trabajador: (r.Trabajador ?? '') as string,
      precio: Number(r.Precio),
      total,
      abonado,
      saldoPendiente: r2(Math.max(0, total - abonado)),
    };
  });
}
