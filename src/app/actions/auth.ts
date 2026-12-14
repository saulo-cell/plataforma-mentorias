"use server";
import { redirect } from "next/navigation";
import { and, eq, gt, isNull } from "drizzle-orm";
import { db, schema } from "@/db";
import { conferirSenha, hashSenha, hashToken } from "@/lib/cripto";
import { criarSessao, encerrarSessao } from "@/lib/sessao";
import { criarLinkAcesso } from "@/lib/acesso";
import { emailNovaSenha, enviarEmail } from "@/lib/email";
import { registrar } from "@/lib/registro";

export type Estado = { erro?: string; ok?: string } | undefined;

const normalizar = (v: FormDataEntryValue | null) => String(v ?? "").trim().toLowerCase();

export async function entrar(_: Estado, form: FormData): Promise<Estado> {
  const email = normalizar(form.get("email"));
  const senha = String(form.get("senha") ?? "");
  if (!email || !senha) return { erro: "Informe e-mail e senha." };
  const [u] = await db.select().from(schema.usuarios).where(eq(schema.usuarios.email, email));
  if (!u || !u.senhaHash || !(await conferirSenha(senha, u.senhaHash))) {
    return { erro: "E-mail ou senha não conferem." };
  }
  if (!u.ativo) return { erro: "Seu acesso está pausado. Fale com o Saulo." };
  await criarSessao(u.id);
  redirect(u.papel === "aluna" ? "/inicio" : "/gestao");
}

export async function sair() {
  await encerrarSessao();
  redirect("/entrar");
}

export async function pedirNovaSenha(_: Estado, form: FormData): Promise<Estado> {
  const email = normalizar(form.get("email"));
  const resposta = { ok: "Se este e-mail estiver cadastrado, você vai receber um link para criar uma nova senha." };
  if (!email) return { erro: "Informe seu e-mail." };
  const [u] = await db.select().from(schema.usuarios).where(eq(schema.usuarios.email, email));
  if (u && u.ativo) {
    const link = await criarLinkAcesso(u.id, "redefinir");
    await enviarEmail({ ...emailNovaSenha(u.nome, link), para: u.email });
  }
  return resposta;
}

export async function definirSenha(_: Estado, form: FormData): Promise<Estado> {
  const token = String(form.get("token") ?? "");
  const senha = String(form.get("senha") ?? "");
  const confirma = String(form.get("confirma") ?? "");
  if (senha.length < 8) return { erro: "A senha precisa ter pelo menos 8 caracteres." };
  if (senha !== confirma) return { erro: "As duas senhas não são iguais." };
  const [t] = await db.select().from(schema.tokens).where(and(
    eq(schema.tokens.tokenHash, hashToken(token)), isNull(schema.tokens.usadoEm), gt(schema.tokens.expiraEm, new Date()),
  ));
  if (!t) return { erro: "Este link expirou ou já foi usado. Peça um novo." };
  await db.update(schema.usuarios).set({ senhaHash: await hashSenha(senha) }).where(eq(schema.usuarios.id, t.usuarioId));
  await db.update(schema.tokens).set({ usadoEm: new Date() }).where(eq(schema.tokens.id, t.id));
  // Troca de senha encerra as sessões antigas.
  await db.delete(schema.sessoes).where(eq(schema.sessoes.usuarioId, t.usuarioId));
  const [u] = await db.select().from(schema.usuarios).where(eq(schema.usuarios.id, t.usuarioId));
  await registrar({ id: u.id, nome: u.nome }, t.tipo === "convite" ? "Fez o primeiro acesso" : "Criou nova senha", { alvoUsuarioId: u.id });
  await criarSessao(u.id);
  redirect(u.papel === "aluna" ? "/inicio" : "/gestao");
}
