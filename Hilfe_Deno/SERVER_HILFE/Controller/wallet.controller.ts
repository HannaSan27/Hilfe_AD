import { Context } from "../Dependencies/dependencies.ts";
import client from "../Models/conexion.ts";

export const getWallet = async (ctx: Context) => {
  try {
    const sesion = ctx.state.usuario as { id?: number; Id_Usuario?: number } | undefined;
    const userId = sesion?.Id_Usuario ?? sesion?.id;

    if (!userId) {
      ctx.response.status = 401;
      ctx.response.body = { mensaje: "No autorizado" };
      return;
    }

    // Buscar o crear wallet
    let result = await client.query(
      "SELECT * FROM wallets WHERE user_id = ?",
      [userId]
    );

    if (result.length === 0) {
      await client.execute(
        "INSERT INTO wallets (user_id, balance) VALUES (?, 0)",
        [userId]
      );
      result = await client.query(
        "SELECT * FROM wallets WHERE user_id = ?",
        [userId]
      );
    }

    const wallet = result[0];

    const transactions = await client.query(
      "SELECT * FROM transactions WHERE wallet_id = ? ORDER BY created_at DESC LIMIT 20",
      [wallet.id]
    );

    ctx.response.status = 200;
    ctx.response.body = {
      balance: parseFloat(wallet.balance),
      transactions,
    };
  } catch (error) {
    console.error(error);
    ctx.response.status = 500;
    ctx.response.body = { mensaje: "Error al obtener billetera", error: String(error) };
  }
};

export const deposit = async (ctx: Context) => {
  try {
    const sesion = ctx.state.usuario as { id?: number; Id_Usuario?: number } | undefined;
    const userId = sesion?.Id_Usuario ?? sesion?.id;

    if (!userId) {
      ctx.response.status = 401;
      ctx.response.body = { mensaje: "No autorizado" };
      return;
    }

    const body = await ctx.request.body.json();
    const amount = parseFloat(body.amount);

    if (!amount || amount <= 0) {
      ctx.response.status = 400;
      ctx.response.body = { mensaje: "Monto inválido" };
      return;
    }

    let result = await client.query(
      "SELECT * FROM wallets WHERE user_id = ?",
      [userId]
    );

    if (result.length === 0) {
      await client.execute(
        "INSERT INTO wallets (user_id, balance) VALUES (?, 0)",
        [userId]
      );
      result = await client.query(
        "SELECT * FROM wallets WHERE user_id = ?",
        [userId]
      );
    }

    const wallet = result[0];
    const newBalance = parseFloat(wallet.balance) + amount;

    await client.execute(
      "UPDATE wallets SET balance = ? WHERE id = ?",
      [newBalance, wallet.id]
    );

    await client.execute(
      "INSERT INTO transactions (wallet_id, type, amount, description) VALUES (?, ?, ?, ?)",
      [wallet.id, "deposit", amount, "Recarga de saldo"]
    );

    ctx.response.status = 200;
    ctx.response.body = { mensaje: "Recarga exitosa", balance: newBalance };
  } catch (error) {
    console.error(error);
    ctx.response.status = 500;
    ctx.response.body = { mensaje: "Error al recargar", error: String(error) };
  }
};

export const withdraw = async (ctx: Context) => {
  try {
    const sesion = ctx.state.usuario as { id?: number; Id_Usuario?: number } | undefined;
    const userId = sesion?.Id_Usuario ?? sesion?.id;

    if (!userId) {
      ctx.response.status = 401;
      ctx.response.body = { mensaje: "No autorizado" };
      return;
    }

    const body = await ctx.request.body.json();
    const amount = parseFloat(body.amount);

    if (!amount || amount <= 0) {
      ctx.response.status = 400;
      ctx.response.body = { mensaje: "Monto inválido" };
      return;
    }

    const result = await client.query(
      "SELECT * FROM wallets WHERE user_id = ?",
      [userId]
    );

    if (result.length === 0) {
      ctx.response.status = 400;
      ctx.response.body = { mensaje: "No tienes billetera" };
      return;
    }

    const wallet = result[0];

    if (parseFloat(wallet.balance) < amount) {
      ctx.response.status = 400;
      ctx.response.body = { mensaje: "Saldo insuficiente" };
      return;
    }

    const newBalance = parseFloat(wallet.balance) - amount;

    await client.execute(
      "UPDATE wallets SET balance = ? WHERE id = ?",
      [newBalance, wallet.id]
    );

    await client.execute(
      "INSERT INTO transactions (wallet_id, type, amount, description) VALUES (?, ?, ?, ?)",
      [wallet.id, "withdraw", amount, "Retiro de saldo"]
    );

    ctx.response.status = 200;
    ctx.response.body = { mensaje: "Retiro exitoso", balance: newBalance };
  } catch (error) {
    console.error(error);
    ctx.response.status = 500;
    ctx.response.body = { mensaje: "Error al retirar", error: String(error) };
  }
};

export const generarFirmaWompi = async (ctx: Context) => {
  try {
    const sesion = ctx.state.usuario as { id?: number; Id_Usuario?: number } | undefined;
    const userId = sesion?.Id_Usuario ?? sesion?.id;

    if (!userId) {
      ctx.response.status = 401;
      ctx.response.body = { ok: false, mensaje: "No autorizado" };
      return;
    }

    const body = await ctx.request.body.json();
    const amount = parseFloat(body.amount);

    if (!amount || amount < 1500) {
      ctx.response.status = 400;
      ctx.response.body = { ok: false, mensaje: "El monto mínimo de prueba es $1.500 COP" };
      return;
    }

    // Wompi exige el monto en centavos
    const amountInCents = Math.round(amount * 100);
    const currency = "COP";
    const reference = `HILFE-W${userId}-${Date.now()}`;
    const publicKey = Deno.env.get("WOMPI_PUBLIC_KEY") || "";
    const integritySecret = Deno.env.get("WOMPI_INTEGRITY_SECRET") || "";

    if (!publicKey || !integritySecret) {
      ctx.response.status = 500;
      ctx.response.body = { ok: false, mensaje: "Faltan llaves de Wompi en el .env del servidor" };
      return;
    }

    // Firma SHA-256 obligatoria: "<Referencia><MontoEnCentavos><Moneda><SecretoIntegridad>"
    const cadena = `${reference}${amountInCents}${currency}${integritySecret}`;
    const hashBuffer = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(cadena));
    const signature = Array.from(new Uint8Array(hashBuffer))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");

    ctx.response.status = 200;
    ctx.response.body = {
      ok: true,
      publicKey,
      reference,
      amountInCents,
      currency,
      signature,
    };
  } catch (error) {
    console.error(error);
    ctx.response.status = 500;
    ctx.response.body = { ok: false, mensaje: "Error generando firma de Wompi", error: String(error) };
  }
};