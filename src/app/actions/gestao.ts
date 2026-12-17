"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { and, eq, inArray, sql } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { exigirGestao } from "@/lib/sessao";
import { criarLinkAcesso } from "@/lib/acesso";
import { emailBoasVindas, enviarEmail } from "@/lib/email";
import { registrar } from "@/lib/registro";

export type EstadoGestao = { erro?: string; ok?: string; link?: string } | undefined;

const texto = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const opcional = (f: FormData, k: string) => texto(f, k) || null;

const dadosAluna = z.object({
  nome: z.string().min(2, "Informe o nome completo."),
  email: z.string().email("E-mail inválido."),
});

async function nomesMentorias(ids: string[]) {
  if (!ids.length) return [];
  const ms = await db.select({ nome: schema.mentorias.nome }).from(schema.mentorias).where(inArray(schema.mentorias.id, ids));
  return ms.map((m) => m.nome);
}

/** Envia o e-mail de boas-vindas e devolve o link (para copiar e mandar por WhatsApp, se preciso). */
async function convidar(usuarioId: string, nome: string, email: string, mentoriaIds: string[]) {
  const link = await criarLinkAcesso(usuarioId, "convite");
  const { enviado } = await enviarEmail({ ...emailBoasVindas(nome, link, await nomesMentorias(mentoriaIds)), para: email });
  return { link, enviado };
}

export async function cadastrarAluna(_: EstadoGestao, f: FormData): Promise<EstadoGestao> {
  const eu = await exigirGestao("alunas");
  const nome = texto(f, "nome");
  const email = texto(f, "email").toLowerCase();
  const v = dadosAluna.safeParse({ nome, email });
  if (!v.success) return { erro: v.error.issues[0].message };
  const [existe] = await db.select({ id: schema.usuarios.id }).from(schema.usuarios).where(eq(schema.usuarios.email, email));
  if (existe) return { erro: "Já existe um cadastro com este e-mail." };

  const mentoriaIds = f.getAll("mentorias").map(String).filter(Boolean);
  const acessoAte = opcional(f, "acessoAte");
  const [nova] = await db.insert(schema.usuarios).values({
    nome, email, telefone: opcional(f, "telefone"), empresa: opcional(f, "empresa"), papel: "aluna",
  }).returning();
  if (mentoriaIds.length) {
    await db.insert(schema.matriculas).values(mentoriaIds.map((mentoriaId) => ({ usuarioId: nova.id, mentoriaId, acessoAte })));
  }
  await registrar(eu, "Cadastrou aluna", { alvoUsuarioId: nova.id, detalhe: (await nomesMentorias(mentoriaIds)).join(", ") || "sem mentoria" });

  if (f.get("enviarEmail") === "on") {
    const { enviado } = await convidar(nova.id, nome, email, mentoriaIds);
    await registrar(eu, enviado ? "Enviou e-mail de acesso" : "Gerou link de acesso", { alvoUsuarioId: nova.id });
  }
  revalidatePath("/gestao", "layout");
  redirect(`/gestao/alunas/${nova.id}?nova=1`);
}

export async function salvarDadosAluna(_: EstadoGestao, f: FormData): Promise<EstadoGestao> {
  const eu = await exigirGestao("alunas");
  const id = texto(f, "id");
  const nome = texto(f, "nome");
  const email = texto(f, "email").toLowerCase();
  const v = dadosAluna.safeParse({ nome, email });
  if (!v.success) return { erro: v.error.issues[0].message };
  const [outro] = await db.select({ id: schema.usuarios.id }).from(schema.usuarios).where(eq(schema.usuarios.email, email));
  if (outro && outro.id !== id) return { erro: "Este e-mail já pertence a outro cadastro." };
  await db.update(schema.usuarios).set({ nome, email, telefone: opcional(f, "telefone"), empresa: opcional(f, "empresa") })
    .where(and(eq(schema.usuarios.id, id), eq(schema.usuarios.papel, "aluna")));
  await registrar(eu, "Editou dados da aluna", { alvoUsuarioId: id });
  revalidatePath("/gestao", "layout");
  return { ok: "Dados salvos." };
}

export async function reenviarAcesso(_: EstadoGestao, f: FormData): Promise<EstadoGestao> {
  const eu = await exigirGestao("alunas");
  const id = texto(f, "id");
  const [u] = await db.select().from(schema.usuarios).where(eq(schema.usuarios.id, id));
  if (!u) return { erro: "Cadastro não encontrado." };
  const mats = await db.select({ id: schema.matriculas.mentoriaId }).from(schema.matriculas).where(eq(schema.matriculas.usuarioId, id));
  const { link, enviado } = await convidar(u.id, u.nome, u.email, mats.map((m) => m.id));
  await registrar(eu, enviado ? "Reenviou e-mail de acesso" : "Gerou link de acesso", { alvoUsuarioId: id });
  return {
    ok: enviado ? `E-mail enviado para ${u.email}. Se preferir, copie o link abaixo e mande por WhatsApp.`
      : "O envio de e-mails ainda não está configurado. Copie o link abaixo e mande para a aluna (vale 14 dias).",
    link,
  };
}

export async function adicionarMentoria(_: EstadoGestao, f: FormData): Promise<EstadoGestao> {
  const eu = await exigirGestao("acessos");
  const usuarioId = texto(f, "id");
  const mentoriaId = texto(f, "mentoriaId");
  if (!mentoriaId) return { erro: "Escolha a mentoria." };
  await db.insert(schema.matriculas).values({ usuarioId, mentoriaId, acessoAte: opcional(f, "acessoAte") }).onConflictDoNothing();
  await registrar(eu, "Liberou mentoria", { alvoUsuarioId: usuarioId, detalhe: (await nomesMentorias([mentoriaId])).join("") });
  revalidatePath("/gestao", "layout");
  return { ok: "Mentoria liberada." };
}

export async function alterarMatricula(f: FormData) {
  const eu = await exigirGestao("acessos");
  const id = texto(f, "matriculaId");
  const acao = texto(f, "acao");
  const [m] = await db.select().from(schema.matriculas).where(eq(schema.matriculas.id, id));
  if (!m) return;
  const nome = (await nomesMentorias([m.mentoriaId])).join("");
  if (acao === "bloquear" || acao === "liberar") {
    await db.update(schema.matriculas).set({ status: acao === "bloquear" ? "bloqueada" : "ativa" }).where(eq(schema.matriculas.id, id));
    await registrar(eu, acao === "bloquear" ? "Pausou acesso" : "Reativou acesso", { alvoUsuarioId: m.usuarioId, detalhe: nome });
  } else if (acao === "prazo") {
    const acessoAte = opcional(f, "acessoAte");
    await db.update(schema.matriculas).set({ acessoAte }).where(eq(schema.matriculas.id, id));
    await registrar(eu, "Alterou prazo de acesso", { alvoUsuarioId: m.usuarioId, detalhe: `${nome}: ${acessoAte ?? "sem prazo"}` });
  } else if (acao === "remover") {
    await db.delete(schema.matriculas).where(eq(schema.matriculas.id, id));
    await registrar(eu, "Removeu mentoria", { alvoUsuarioId: m.usuarioId, detalhe: nome });
  }
  revalidatePath("/gestao", "layout");
}

export async function alternarCadastro(f: FormData) {
  const eu = await exigirGestao("acessos");
  const id = texto(f, "id");
  const ativar = texto(f, "ativar") === "1";
  await db.update(schema.usuarios).set({ ativo: ativar }).where(and(eq(schema.usuarios.id, id), eq(schema.usuarios.papel, "aluna")));
  if (!ativar) await db.delete(schema.sessoes).where(eq(schema.sessoes.usuarioId, id));
  await registrar(eu, ativar ? "Reativou cadastro" : "Pausou cadastro (todas as mentorias)", { alvoUsuarioId: id });
  revalidatePath("/gestao", "layout");
}

const slugify = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

export async function salvarMentoria(_: EstadoGestao, f: FormData): Promise<EstadoGestao> {
  const eu = await exigirGestao("cursos");
  const id = texto(f, "id");
  const nome = texto(f, "nome");
  if (nome.length < 2) return { erro: "Informe o nome da mentoria." };
  const slug = slugify(texto(f, "slug") || nome);
  const valores = { nome, slug, descricao: opcional(f, "descricao"), temTestes: f.get("temTestes") === "on", ativa: id ? f.get("ativa") === "on" : true,
    bonusDe: (texto(f, "bonusDe") || null) as string | null };
  if (valores.bonusDe && valores.bonusDe === id) return { erro: "Uma mentoria não pode ser bônus dela mesma." };
  const [conflito] = await db.select({ id: schema.mentorias.id }).from(schema.mentorias).where(eq(schema.mentorias.slug, slug));
  if (conflito && conflito.id !== id) return { erro: "Já existe uma mentoria com este endereço." };
  if (id) {
    await db.update(schema.mentorias).set(valores).where(eq(schema.mentorias.id, id));
    await registrar(eu, "Editou mentoria", { detalhe: nome });
  } else {
    const [{ maior }] = await db.select({ maior: sql<number>`coalesce(max(${schema.mentorias.ordem}), 0)`.mapWith(Number) }).from(schema.mentorias);
    await db.insert(schema.mentorias).values({ ...valores, ordem: maior + 1 });
    await registrar(eu, "Criou mentoria", { detalhe: nome });
  }
  revalidatePath("/", "layout");
  return { ok: "Mentoria salva." };
}
