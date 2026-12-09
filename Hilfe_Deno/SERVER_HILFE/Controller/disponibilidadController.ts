import { Context, RouterContext } from "../Dependencies/dependencies.ts";
import client from "../Models/conexion.ts";
import { nuevaConexion } from "../Models/conexion.ts";
import type { Disponibilidad } from "../Models/disponibilidadModel.ts";

const DIAS_VALIDOS = new Set([
  "Lunes",
  "Martes",
  "Miércoles",
  "Jueves",
  "Viernes",
  "Sábado",
  "Domingo",
]);
type HorarioEntrada = Pick<
  Disponibilidad,
  "Dia_Semana" | "Hora_Inicio" | "Hora_Fin"
>;

export const reemplazarDisponibilidadServicio = async (
  ctx: RouterContext<string>,
) => {
  const { id } = ctx.params as { id: string };
  let db: Awaited<ReturnType<typeof nuevaConexion>> | undefined;
  let enTransaccion = false;
  try {
    const body = await ctx.request.body.json();
    const trabajadorId = Number(body.Id_Trabajador);
    const sesion = ctx.state.usuario as
      | { id?: number; rol?: number }
      | undefined;
    if (Number(sesion?.rol) !== 2 || Number(sesion?.id) !== trabajadorId) {
      ctx.response.status = 403;
      ctx.response.body = {
        mensaje:
          "Solo puedes cambiar la disponibilidad de tus propios servicios.",
      };
      return;
    }
    const horariosCrudos: unknown[] | null = Array.isArray(body.horarios)
      ? body.horarios
      : null;
    const horariosValidos =
      horariosCrudos?.every((valor): valor is HorarioEntrada => {
        if (!valor || typeof valor !== "object") return false;
        const h = valor as Record<string, unknown>;
        return typeof h.Dia_Semana === "string" &&
          DIAS_VALIDOS.has(h.Dia_Semana) &&
          typeof h.Hora_Inicio === "string" && typeof h.Hora_Fin === "string" &&
          h.Hora_Inicio.length > 0 && h.Hora_Fin.length > 0 &&
          h.Hora_Inicio < h.Hora_Fin;
      }) ?? false;
    if (!trabajadorId || !horariosCrudos || !horariosValidos) {
      ctx.response.status = 400;
      ctx.response.body = {
        mensaje: "Indica horarios válidos para cada día seleccionado.",
      };
      return;
    }
    const horarios = horariosCrudos as HorarioEntrada[];
    db = await nuevaConexion();
    await db.execute("START TRANSACTION");
    enTransaccion = true;
    const propietario = await db.query(
      "SELECT Id_Servicio FROM servicios WHERE Id_Servicio = ? AND Id_Trabajador = ? FOR UPDATE",
      [id, trabajadorId],
    );
    if (!propietario.length) {
      await db.execute("ROLLBACK");
      enTransaccion = false;
      ctx.response.status = 404;
      ctx.response.body = {
        mensaje: "No se encontró el servicio del trabajador.",
      };
      return;
    }
    await db.execute("DELETE FROM disponibilidad WHERE Id_Servicio = ?", [id]);
    for (const horario of horarios) {
      await db.execute(
        "INSERT INTO disponibilidad (Id_Servicio, Dia_Semana, Hora_Inicio, Hora_Fin) VALUES (?, ?, ?, ?)",
        [id, horario.Dia_Semana, horario.Hora_Inicio, horario.Hora_Fin],
      );
    }
    await db.execute("COMMIT");
    enTransaccion = false;
    ctx.response.status = 200;
    ctx.response.body = {
      mensaje: "Disponibilidad guardada correctamente",
      horarios,
    };
  } catch (error) {
    if (db && enTransaccion) await db.execute("ROLLBACK").catch(() => {});
    ctx.response.status = 500;
    ctx.response.body = {
      mensaje: "Error al guardar la disponibilidad",
      error: String(error),
    };
  } finally {
    if (db) await db.close().catch(() => {});
  }
};

export const getDisponibilidad = async (ctx: Context) => {
  try {
    const url = ctx.request.url;
    const servicio = url.searchParams.get("servicio");

    let sql = "SELECT * FROM disponibilidad WHERE 1 = 1";
    const params: unknown[] = [];

    if (servicio) {
      sql += " AND Id_Servicio = ?";
      params.push(servicio);
    }

    sql +=
      " ORDER BY Id_Servicio, FIELD(Dia_Semana, 'Lunes','Martes','Miércoles','Jueves','Viernes','Sábado','Domingo')";

    const result = await client.query(sql, params);
    ctx.response.status = 200;
    ctx.response.body = result;
  } catch (error) {
    ctx.response.status = 500;
    ctx.response.body = {
      mensaje: "Error al obtener la disponibilidad",
      error: String(error),
    };
  }
};

export const getDisponibilidadPorId = async (ctx: RouterContext<string>) => {
  const { id } = ctx.params as { id: string };
  try {
    const result = await client.query(
      "SELECT * FROM disponibilidad WHERE Id_Disponibilidad = ?",
      [id],
    );
    if (result.length === 0) {
      ctx.response.status = 404;
      ctx.response.body = { mensaje: "Disponibilidad no encontrada" };
      return;
    }
    ctx.response.status = 200;
    ctx.response.body = result[0];
  } catch (error) {
    ctx.response.status = 500;
    ctx.response.body = {
      mensaje: "Error al obtener la disponibilidad",
      error: String(error),
    };
  }
};

export const crearDisponibilidad = async (ctx: Context) => {
  try {
    const sesion = ctx.state.usuario as
      | { id?: number; rol?: number }
      | undefined;
    if (!sesion?.id || Number(sesion.rol) !== 2) {
      ctx.response.status = 403;
      ctx.response.body = {
        mensaje: "Solo un trabajador puede crear disponibilidad.",
      };
      return;
    }
    const body: Partial<Disponibilidad> = await ctx.request.body.json();
    const { Id_Servicio, Dia_Semana, Hora_Inicio, Hora_Fin } = body;

    if (!Id_Servicio || !Dia_Semana || !Hora_Inicio || !Hora_Fin) {
      ctx.response.status = 400;
      ctx.response.body = {
        mensaje:
          "Id_Servicio, Dia_Semana, Hora_Inicio y Hora_Fin son obligatorios",
      };
      return;
    }

    if (Hora_Inicio >= Hora_Fin) {
      ctx.response.status = 400;
      ctx.response.body = {
        mensaje: "Hora_Inicio debe ser anterior a Hora_Fin",
      };
      return;
    }

    const servicio = await client.query(
      "SELECT Id_Servicio FROM servicios WHERE Id_Servicio = ? AND Id_Trabajador = ?",
      [Id_Servicio, sesion.id],
    );
    if (!servicio.length) {
      ctx.response.status = 403;
      ctx.response.body = {
        mensaje: "Solo puedes crear disponibilidad para tus propios servicios.",
      };
      return;
    }

    await client.execute(
      "INSERT INTO disponibilidad (Id_Servicio, Dia_Semana, Hora_Inicio, Hora_Fin) VALUES (?, ?, ?, ?)",
      [Id_Servicio, Dia_Semana, Hora_Inicio, Hora_Fin],
    );

    ctx.response.status = 201;
    ctx.response.body = { mensaje: "Disponibilidad creada correctamente" };
  } catch (error) {
    ctx.response.status = 500;
    ctx.response.body = {
      mensaje: "Error al crear la disponibilidad",
      error: String(error),
    };
  }
};

export const actualizarDisponibilidad = async (ctx: RouterContext<string>) => {
  const { id } = ctx.params as { id: string };
  try {
    const sesion = ctx.state.usuario as
      | { id?: number; rol?: number }
      | undefined;
    if (!sesion?.id || Number(sesion.rol) !== 2) {
      ctx.response.status = 403;
      ctx.response.body = {
        mensaje: "Solo un trabajador puede editar disponibilidad.",
      };
      return;
    }
    const propia = await client.query(
      `SELECT d.Id_Disponibilidad FROM disponibilidad d
       JOIN servicios s ON s.Id_Servicio = d.Id_Servicio
       WHERE d.Id_Disponibilidad = ? AND s.Id_Trabajador = ?`,
      [id, sesion.id],
    );
    if (!propia.length) {
      ctx.response.status = 404;
      ctx.response.body = {
        mensaje: "No se encontró disponibilidad de tus servicios.",
      };
      return;
    }
    const body: Partial<Disponibilidad> = await ctx.request.body.json();
    const { Dia_Semana, Hora_Inicio, Hora_Fin } = body;

    if (Hora_Inicio && Hora_Fin && Hora_Inicio >= Hora_Fin) {
      ctx.response.status = 400;
      ctx.response.body = {
        mensaje: "Hora_Inicio debe ser anterior a Hora_Fin",
      };
      return;
    }

    await client.execute(
      "UPDATE disponibilidad SET Dia_Semana = ?, Hora_Inicio = ?, Hora_Fin = ? WHERE Id_Disponibilidad = ?",
      [Dia_Semana, Hora_Inicio, Hora_Fin, id],
    );

    ctx.response.status = 200;
    ctx.response.body = { mensaje: "Disponibilidad actualizada correctamente" };
  } catch (error) {
    ctx.response.status = 500;
    ctx.response.body = {
      mensaje: "Error al actualizar la disponibilidad",
      error: String(error),
    };
  }
};

export const eliminarDisponibilidad = async (ctx: RouterContext<string>) => {
  const { id } = ctx.params as { id: string };
  try {
    const sesion = ctx.state.usuario as
      | { id?: number; rol?: number }
      | undefined;
    if (!sesion?.id || Number(sesion.rol) !== 2) {
      ctx.response.status = 403;
      ctx.response.body = {
        mensaje: "Solo un trabajador puede eliminar disponibilidad.",
      };
      return;
    }
    const propia = await client.query(
      `SELECT d.Id_Disponibilidad FROM disponibilidad d
       JOIN servicios s ON s.Id_Servicio = d.Id_Servicio
       WHERE d.Id_Disponibilidad = ? AND s.Id_Trabajador = ?`,
      [id, sesion.id],
    );
    if (!propia.length) {
      ctx.response.status = 404;
      ctx.response.body = {
        mensaje: "No se encontró disponibilidad de tus servicios.",
      };
      return;
    }
    await client.execute(
      "DELETE FROM disponibilidad WHERE Id_Disponibilidad = ?",
      [id],
    );
    ctx.response.status = 200;
    ctx.response.body = { mensaje: "Disponibilidad eliminada correctamente" };
  } catch (error) {
    ctx.response.status = 500;
    ctx.response.body = {
      mensaje: "Error al eliminar la disponibilidad",
      error: String(error),
    };
  }
};
