import nodemailer from 'nodemailer';

const host = import.meta.env.SMTP_HOST;
const port = Number(import.meta.env.SMTP_PORT ?? 465);

const transporter = host
  ? nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user: import.meta.env.SMTP_USER, pass: import.meta.env.SMTP_PASS },
  })
  : null;

const FROM = import.meta.env.SMTP_FROM ?? import.meta.env.SMTP_USER;

const esc = (s: string) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const cop = (n: number) =>
  new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 }).format(n);

const fechaFmt = (d: Date) =>
  new Intl.DateTimeFormat('es-CO', { dateStyle: 'long', timeStyle: 'short', timeZone: 'America/Bogota' }).format(d);

/* ---------- código de verificación (retiros) ---------- */
export async function enviarCodigo(para: string, nombre: string, codigo: string, accion: string, monto: number) {
  if (!transporter) {
    if (import.meta.env.DEV) { console.log(`[DEV] Código para ${para}: ${codigo}`); return; }
    throw new Error('CORREO_ERROR');
  }
  const verbo = accion === 'retirar' ? 'un retiro' : 'una recarga';
  const valor = cop(monto);
  try {
    await transporter.sendMail({
      from: FROM,
      to: para,
      subject: `Tu código de verificación Hilf'e: ${codigo}`,
      text: `Hola ${nombre}, tu código para confirmar ${verbo} de ${valor} es ${codigo}. Vence en 10 minutos. Si no fuiste tú, ignora este mensaje.`,
      html: `<div style="font-family:Arial,sans-serif;max-width:420px;margin:auto;padding:24px;border:1px solid #e2e8f0;border-radius:16px">
        <h2 style="margin:0 0 8px">Hilf<span style="color:#2563eb">'e</span></h2>
        <p>Hola ${esc(nombre)}, usa este código para confirmar ${verbo} de <b>${valor}</b>:</p>
        <p style="font-size:34px;font-weight:800;letter-spacing:8px;margin:16px 0;color:#1d4ed8">${codigo}</p>
        <p style="color:#64748b;font-size:13px">Vence en 10 minutos. Si no fuiste tú, ignora este mensaje y no compartas el código.</p>
      </div>`,
    });
  } catch (e) {
    console.error('Error enviando correo:', e);
    throw new Error('CORREO_ERROR');
  }
}

/* ---------- plantillas de la billetera ---------- */
function plantilla(titulo: string, saludo: string, filas: [string, string][], nota = '') {
  const tabla = filas
    .map(
      ([k, v]) =>
        `<tr><td style="padding:8px 0;color:#64748b">${esc(k)}</td><td style="padding:8px 0;text-align:right;font-weight:600;color:#0f172a">${esc(v)}</td></tr>`
    )
    .join('');
  return `<div style="font-family:Arial,sans-serif;max-width:480px;margin:auto;padding:24px;border:1px solid #e2e8f0;border-radius:16px">
    <h2 style="margin:0 0 4px">Hilf<span style="color:#2563eb">'e</span></h2>
    <h3 style="margin:0 0 16px;color:#0f172a">${esc(titulo)}</h3>
    <p style="color:#334155">Hola ${esc(saludo)},</p>
    <table style="width:100%;border-collapse:collapse;border-top:1px solid #e2e8f0;border-bottom:1px solid #e2e8f0">${tabla}</table>
    ${nota ? `<p style="color:#64748b;font-size:13px;margin-top:16px">${esc(nota)}</p>` : ''}
  </div>`;
}

async function enviarHtml(para: string, asunto: string, html: string) {
  if (!transporter) {
    if (import.meta.env.DEV) { console.log(`[DEV] Correo "${asunto}" para ${para}`); return; }
    throw new Error('CORREO_ERROR');
  }
  await transporter.sendMail({ from: FROM, to: para, subject: asunto, html });
}

export async function enviarConfirmacionRecarga(d: {
  para: string;
  nombre: string;
  monto: number;
  referencia: string;
  metodo: string;
  saldoNuevo: number;
  fecha: Date;
}) {
  await enviarHtml(
    d.para,
    "Recarga exitosa · Hilf'e",
    plantilla('Recarga exitosa', d.nombre, [
      ['Monto recargado', cop(d.monto)],
      ['Método', d.metodo],
      ['Referencia', d.referencia],
      ['Fecha', fechaFmt(d.fecha)],
      ['Saldo actual', cop(d.saldoNuevo)],
    ])
  );
}

export async function enviarConfirmacionRetiro(d: {
  para: string;
  nombre: string;
  monto: number;
  destino: string;
  saldoNuevo: number;
  fecha: Date;
}) {
  await enviarHtml(
    d.para,
    "Retiro realizado · Hilf'e",
    plantilla(
      'Retiro realizado',
      d.nombre,
      [
        ['Monto retirado', cop(d.monto)],
        ['Destino', d.destino],
        ['Fecha', fechaFmt(d.fecha)],
        ['Saldo actual', cop(d.saldoNuevo)],
      ],
      'Este retiro es simulado (modo pruebas).'
    )
  );
}

export async function enviarNotificacionPago(d: {
  para: string;
  nombre: string;
  monto: number;
  servicio: string;
  trabajador: string;
  saldoNuevo: number;
}) {
  await enviarHtml(
    d.para,
    "Pago de servicio · Hilf'e",
    plantilla('Pago de servicio realizado', d.nombre, [
      ['Servicio', d.servicio],
      ['Profesional', d.trabajador],
      ['Total pagado', cop(d.monto)],
      ['Saldo actual', cop(d.saldoNuevo)],
    ])
  );
}