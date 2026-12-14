import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { and, eq, gt } from "drizzle-orm";
import { db, schema } from "@/db";
import { gerarToken, hashToken } from "./cripto";
import { temPermissao, type Permissao } from "./permissoes";

const COOKIE = "sessao";
const DURACAO_DIAS = 30;

export async function criarSessao(usuarioId: string) {
  const token = gerarToken();
  const expiraEm = new Date(Date.now() + DURACAO_DIAS * 86400_000);
  await db.insert(schema.sessoes).values({ id: hashToken(token), usuarioId, expiraEm });
  await db.update(schema.usuarios).set({ ultimoAcesso: new Date() }).where(eq(schema.usuarios.id, usuarioId));
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiraEm,
  });
}

export async function encerrarSessao() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) await db.delete(schema.sessoes).where(eq(schema.sessoes.id, hashToken(token)));
  jar.delete(COOKIE);
}

export type UsuarioLogado = {
  id: string;
  nome: string;
  email: string;
  papel: "dono" | "admin" | "aluna";
  permissoes: string[];
};

/** Usuário da sessão atual, ou null. Lido uma vez por requisição. */
export const usuarioAtual = cache(async (): Promise<UsuarioLogado | null> => {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const [linha] = await db
    .select({
      id: schema.usuarios.id,
      nome: schema.usuarios.nome,
      email: schema.usuarios.email,
      papel: schema.usuarios.papel,
      permissoes: schema.usuarios.permissoes,
      ativo: schema.usuarios.ativo,
    })
    .from(schema.sessoes)
    .innerJoin(schema.usuarios, eq(schema.usuarios.id, schema.sessoes.usuarioId))
    .where(and(eq(schema.sessoes.id, hashToken(token)), gt(schema.sessoes.expiraEm, new Date())));
  if (!linha || !linha.ativo) return null;
  return { id: linha.id, nome: linha.nome, email: linha.email, papel: linha.papel, permissoes: linha.permissoes };
});

export async function exigirLogin(): Promise<UsuarioLogado> {
  const u = await usuarioAtual();
  if (!u) redirect("/entrar");
  return u;
}

/** Só dono e administradores entram na Gestão. */
export async function exigirGestao(permissao?: Permissao): Promise<UsuarioLogado> {
  const u = await exigirLogin();
  if (u.papel === "aluna") redirect("/inicio");
  if (permissao && !temPermissao(u, permissao)) redirect("/gestao?sem-permissao=1");
  return u;
}
