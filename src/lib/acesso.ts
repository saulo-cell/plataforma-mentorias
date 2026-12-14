import "server-only";
import { and, eq, isNull } from "drizzle-orm";
import { db, schema } from "@/db";
import { gerarToken, hashToken } from "./cripto";

const VALIDADE = { convite: 14, redefinir: 1 } as const; // dias

export function urlBase() {
  return (process.env.APP_URL ?? "http://localhost:3000").replace(/\/$/, "");
}

/** Cria um link de primeiro acesso (convite) ou de nova senha. Links anteriores do mesmo tipo deixam de valer. */
export async function criarLinkAcesso(usuarioId: string, tipo: "convite" | "redefinir") {
  await db
    .update(schema.tokens)
    .set({ usadoEm: new Date() })
    .where(and(eq(schema.tokens.usuarioId, usuarioId), eq(schema.tokens.tipo, tipo), isNull(schema.tokens.usadoEm)));
  const token = gerarToken();
  await db.insert(schema.tokens).values({
    usuarioId,
    tipo,
    tokenHash: hashToken(token),
    expiraEm: new Date(Date.now() + VALIDADE[tipo] * 86400_000),
  });
  return `${urlBase()}/acesso/${token}`;
}
