export { Application, Context, Router } from "@oak/oak";
export type { RouterContext } from "@oak/oak";
export { Client } from "mysql";
import bcrypt from "bcryptjs";
export { create, verify } from "@zaubrik/djwt";
export { SMTPClient } from "denomailer";
export { createRemoteJWKSet, jwtVerify } from "jose";

export const hash = (password: string): string => {
  return bcrypt.hashSync(password, 10);
};

export const verificarContrasena = (
  password: string,
  hashGuardado: string,
): boolean => {
  return bcrypt.compareSync(password, hashGuardado);
};
