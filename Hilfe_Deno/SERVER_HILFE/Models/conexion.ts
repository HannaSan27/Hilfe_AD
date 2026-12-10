import { Client } from "./../Dependencies/dependencies.ts";

const usarSSL = Deno.env.get("DB_SSL") === "true";

const config = {
  hostname: Deno.env.get("DB_HOST") || "localhost",
  port: Number(Deno.env.get("DB_PORT")) || 3306,
  username: Deno.env.get("DB_USER") || "root",
  password: Deno.env.get("DB_PASSWORD") || "",
  db: Deno.env.get("DB_NAME") || "hilfe",
  charset: "utf8mb4",
  ...(usarSSL && {
    tls: {
      mode: "verify_identity" as any,
      caCerts: [await Deno.readTextFile("./ca.pem")],
    },
  }),
};

export const nuevaConexion = () => new Client().connect(config);

const client = await nuevaConexion();

export default client;
