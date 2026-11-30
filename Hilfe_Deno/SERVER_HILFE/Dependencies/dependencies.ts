export { Application, Router, Context } from "jsr:@oak/oak";
export type { RouterContext } from "jsr:@oak/oak";
export { Client } from "https://deno.land/x/mysql@v2.12.1/mod.ts";
import bcrypt from "npm:bcryptjs";
export { create, verify } from "jsr:@zaubrik/djwt";
export { SMTPClient } from "https://deno.land/x/denomailer@1.6.0/mod.ts";
export { createRemoteJWKSet, jwtVerify } from "npm:jose@5";

export const hash = async (password: string): Promise<string> => {
    return bcrypt.hashSync(password, 10);
};

export const verificarContrasena = async (
    password: string,
    hashGuardado: string,
): Promise<boolean> => {
    return bcrypt.compareSync(password, hashGuardado);
};