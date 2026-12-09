import { Application } from "./Dependencies/dependencies.ts";
import { oakCors } from "@tajpouria/cors";
import authRoutes from "./Routes/authRoutes.ts";
import usuariosRoutes from "./Routes/usuariosRoutes.ts";
import trabajadoresRoutes from "./Routes/trabajadoresRoutes.ts";
import calificacionesRoutes from "./Routes/calificacionesRoutes.ts";
import categoriasRoutes from "./Routes/categoriasRoutes.ts";
import serviciosRoutes from "./Routes/serviciosRoutes.ts";
import disponibilidadRoutes from "./Routes/disponibilidadRoutes.ts";
import imagenesTrabajosRoutes from "./Routes/imagenesTrabajosRoutes.ts";
import solicitudesRoutes from "./Routes/solicitudesRoutes.ts";
import verificacionesRoutes from "./Routes/verificacionesRoutes.ts";
import healthRoutes from "./Routes/healthRoutes.ts";
import chatAyudaRoutes from "./Routes/chatAyudaRoutes.ts";
import walletRoutes from "./Routes/wallet.routes.ts";
import { sincronizarDocumentosLegales } from "./Models/legalesModel.ts";
import { aplicarMigraciones } from "./migrations/runner.ts";

const app = new Application();

// Permite que el frontend (en otro puerto, 4321) pueda llamar a este backend (puerto 8000)
app.use(oakCors());

app.use(async (ctx, next) => {
  try {
    await next();
  } catch (error) {
    console.error(
      `[ERROR ${ctx.request.method} ${ctx.request.url.pathname}]`,
      error,
    );
    ctx.response.status = 500;
    ctx.response.body = {
      ok: false,
      mensaje:
        "Error interno del servidor. Revisa la consola de Deno para ver el detalle.",
    };
  }
});

app.use(authRoutes.routes());
app.use(authRoutes.allowedMethods());

app.use(usuariosRoutes.routes());
app.use(usuariosRoutes.allowedMethods());

app.use(trabajadoresRoutes.routes());
app.use(trabajadoresRoutes.allowedMethods());

app.use(calificacionesRoutes.routes());
app.use(calificacionesRoutes.allowedMethods());

app.use(categoriasRoutes.routes());
app.use(categoriasRoutes.allowedMethods());

app.use(serviciosRoutes.routes());
app.use(serviciosRoutes.allowedMethods());

app.use(disponibilidadRoutes.routes());
app.use(disponibilidadRoutes.allowedMethods());

app.use(imagenesTrabajosRoutes.routes());
app.use(imagenesTrabajosRoutes.allowedMethods());

app.use(solicitudesRoutes.routes());
app.use(solicitudesRoutes.allowedMethods());

app.use(verificacionesRoutes.routes());
app.use(verificacionesRoutes.allowedMethods());

app.use(healthRoutes.routes());
app.use(healthRoutes.allowedMethods());

app.use(chatAyudaRoutes.routes());
app.use(chatAyudaRoutes.allowedMethods());

app.use(walletRoutes.routes());
app.use(walletRoutes.allowedMethods());

try {
  await aplicarMigraciones();
} catch (e) {
  console.error("No se pudieron aplicar las migraciones al iniciar:", e);
}

try {
  await sincronizarDocumentosLegales();
} catch (e) {
  console.warn("No se pudieron sincronizar documentos legales al inicio:", e);
}

const puerto = Number(Deno.env.get("PORT")) || 8000;
const host = Deno.env.get("HOST") || "0.0.0.0";
console.log(`Servidor corriendo en http://${host}:${puerto}`);
await app.listen({ hostname: host, port: puerto });
