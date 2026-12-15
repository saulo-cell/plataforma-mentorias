"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { and, asc, eq, inArray, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { exigirGestao, exigirLogin } from "@/lib/sessao";
import { registrar } from "@/lib/registro";
import { apagarArquivo, guardarArquivo, lerVideoPanda } from "@/lib/conteudo";
import { mentoriasDe } from "@/lib/mentorias";
import type { EstadoGestao } from "./gestao";

const texto = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const opcional = (f: FormData, k: string) => texto(f, k) || null;

async function proximaOrdem(tabela: typeof schema.modulos | typeof schema.aulas, filtro: ReturnType<typeof eq>) {
  const [{ maior }] = await db.select({ maior: sql<number>`coalesce(max(${tabela.ordem}), 0)`.mapWith(Number) }).from(tabela).where(filtro);
  return maior + 1;
}

/** Troca a posição de um item com o vizinho de cima ou de baixo e renumera a lista. */
function reordenar<T extends { id: string }>(itens: T[], id: string, direcao: string): T[] {
  const i = itens.findIndex((x) => x.id === id);
  const j = direcao === "cima" ? i - 1 : i + 1;
  if (i < 0 || j < 0 || j >= itens.length) return itens;
  const copia = [...itens];
  [copia[i], copia[j]] = [copia[j], copia[i]];
  return copia;
}

// ===== Módulos =====

export async function salvarModulo(_: EstadoGestao, f: FormData): Promise<EstadoGestao> {
  const eu = await exigirGestao("cursos");
  const id = texto(f, "id");
  const titulo = texto(f, "titulo");
  if (titulo.length < 2) return { erro: "Informe o título do módulo." };
  const valores = { titulo, descricao: opcional(f, "descricao"), publicado: f.get("publicado") === "on" };
  if (id) {
    await db.update(schema.modulos).set(valores).where(eq(schema.modulos.id, id));
    await registrar(eu, "Editou módulo", { detalhe: titulo });
  } else {
    const mentoriaId = texto(f, "mentoriaId");
    const ordem = await proximaOrdem(schema.modulos, eq(schema.modulos.mentoriaId, mentoriaId));
    await db.insert(schema.modulos).values({ ...valores, mentoriaId, ordem });
    await registrar(eu, "Criou módulo", { detalhe: titulo });
  }
  revalidatePath("/", "layout");
  return { ok: id ? "Módulo salvo." : "Módulo criado." };
}

export async function moverModulo(f: FormData) {
  await exigirGestao("cursos");
  const [m] = await db.select().from(schema.modulos).where(eq(schema.modulos.id, texto(f, "id")));
  if (!m) return;
  const lista = await db.select({ id: schema.modulos.id }).from(schema.modulos).where(eq(schema.modulos.mentoriaId, m.mentoriaId)).orderBy(asc(schema.modulos.ordem), asc(schema.modulos.criadoEm));
  const nova = reordenar(lista, m.id, texto(f, "direcao"));
  await Promise.all(nova.map((x, i) => db.update(schema.modulos).set({ ordem: i + 1 }).where(eq(schema.modulos.id, x.id))));
  revalidatePath("/", "layout");
}

async function apagarMateriaisDasAulas(aulaIds: string[]) {
  if (!aulaIds.length) return;
  const mats = await db.select({ arquivo: schema.materiais.arquivo }).from(schema.materiais).where(inArray(schema.materiais.aulaId, aulaIds));
  await Promise.all(mats.map((m) => apagarArquivo(m.arquivo)));
}

export async function excluirModulo(f: FormData) {
  const eu = await exigirGestao("cursos");
  const [m] = await db.select().from(schema.modulos).where(eq(schema.modulos.id, texto(f, "id")));
  if (!m) return;
  const aulas = await db.select({ id: schema.aulas.id }).from(schema.aulas).where(eq(schema.aulas.moduloId, m.id));
  await apagarMateriaisDasAulas(aulas.map((a) => a.id));
  await db.delete(schema.modulos).where(eq(schema.modulos.id, m.id));
  await registrar(eu, "Excluiu módulo", { detalhe: `${m.titulo} (${aulas.length} aulas)` });
  revalidatePath("/", "layout");
}

// ===== Aulas =====

export async function criarAula(_: EstadoGestao, f: FormData): Promise<EstadoGestao> {
  const eu = await exigirGestao("cursos");
  const moduloId = texto(f, "moduloId");
  const titulo = texto(f, "titulo");
  if (titulo.length < 2) return { erro: "Informe o título da aula." };
  const ordem = await proximaOrdem(schema.aulas, eq(schema.aulas.moduloId, moduloId));
  const [nova] = await db.insert(schema.aulas).values({ moduloId, titulo, ordem }).returning();
  await registrar(eu, "Criou aula", { detalhe: titulo });
  revalidatePath("/", "layout");
  redirect(`/gestao/aulas/${nova.id}`);
}

export async function salvarAula(_: EstadoGestao, f: FormData): Promise<EstadoGestao> {
  const eu = await exigirGestao("cursos");
  const id = texto(f, "id");
  const titulo = texto(f, "titulo");
  if (titulo.length < 2) return { erro: "Informe o título da aula." };
  const video = lerVideoPanda(texto(f, "video"));
  if (video.erro) return { erro: video.erro };
  const duracao = Number(texto(f, "duracaoMin"));
  const publicada = f.get("publicada") === "on";
  if (publicada && !video.url && !texto(f, "descricao")) return { erro: "Para publicar, a aula precisa de um vídeo ou de um texto." };
  await db.update(schema.aulas).set({
    titulo, descricao: opcional(f, "descricao"), videoUrl: video.url,
    duracaoMin: Number.isFinite(duracao) && duracao > 0 ? Math.round(duracao) : null, publicada,
  }).where(eq(schema.aulas.id, id));
  await registrar(eu, "Editou aula", { detalhe: titulo });
  revalidatePath("/", "layout");
  return { ok: publicada ? "Aula salva e publicada." : "Aula salva como rascunho (as alunas ainda não veem)." };
}

export async function moverAula(f: FormData) {
  await exigirGestao("cursos");
  const [a] = await db.select().from(schema.aulas).where(eq(schema.aulas.id, texto(f, "id")));
  if (!a) return;
  const lista = await db.select({ id: schema.aulas.id }).from(schema.aulas).where(eq(schema.aulas.moduloId, a.moduloId)).orderBy(asc(schema.aulas.ordem), asc(schema.aulas.criadoEm));
  const nova = reordenar(lista, a.id, texto(f, "direcao"));
  await Promise.all(nova.map((x, i) => db.update(schema.aulas).set({ ordem: i + 1 }).where(eq(schema.aulas.id, x.id))));
  revalidatePath("/", "layout");
}

export async function excluirAula(f: FormData) {
  const eu = await exigirGestao("cursos");
  const [a] = await db.select({ id: schema.aulas.id, titulo: schema.aulas.titulo, mentoriaId: schema.modulos.mentoriaId })
    .from(schema.aulas).innerJoin(schema.modulos, eq(schema.modulos.id, schema.aulas.moduloId)).where(eq(schema.aulas.id, texto(f, "id")));
  if (!a) return;
  await apagarMateriaisDasAulas([a.id]);
  await db.delete(schema.aulas).where(eq(schema.aulas.id, a.id));
  await registrar(eu, "Excluiu aula", { detalhe: a.titulo });
  revalidatePath("/", "layout");
  redirect(`/gestao/mentorias/${a.mentoriaId}`);
}

// ===== Materiais =====

export async function enviarMaterial(_: EstadoGestao, f: FormData): Promise<EstadoGestao> {
  const eu = await exigirGestao("cursos");
  const aulaId = texto(f, "aulaId");
  const arquivo = f.get("arquivo");
  if (!(arquivo instanceof File) || !arquivo.name) return { erro: "Escolha o arquivo." };
  const r = await guardarArquivo(arquivo);
  if (r.erro !== undefined) return { erro: r.erro };
  const titulo = texto(f, "titulo") || arquivo.name.replace(/\.[^.]+$/, "");
  await db.insert(schema.materiais).values({
    aulaId, titulo, arquivo: r.nome, nomeOriginal: arquivo.name, tipo: arquivo.type || "application/octet-stream", tamanho: arquivo.size,
  });
  await registrar(eu, "Enviou material", { detalhe: titulo });
  revalidatePath("/", "layout");
  return { ok: "Material enviado." };
}

export async function excluirMaterial(f: FormData) {
  const eu = await exigirGestao("cursos");
  const [m] = await db.select().from(schema.materiais).where(eq(schema.materiais.id, texto(f, "id")));
  if (!m) return;
  await apagarArquivo(m.arquivo);
  await db.delete(schema.materiais).where(eq(schema.materiais.id, m.id));
  await registrar(eu, "Excluiu material", { detalhe: m.titulo });
  revalidatePath("/", "layout");
}

// ===== Aluna: marcar aula como concluída =====

export async function alternarConcluida(f: FormData) {
  const u = await exigirLogin();
  const aulaId = texto(f, "aulaId");
  const [a] = await db.select({ mentoriaId: schema.modulos.mentoriaId, publicada: schema.aulas.publicada })
    .from(schema.aulas).innerJoin(schema.modulos, eq(schema.modulos.id, schema.aulas.moduloId)).where(eq(schema.aulas.id, aulaId));
  if (!a || !a.publicada) return;
  const liberada = (await mentoriasDe(u)).some((m) => m.id === a.mentoriaId && m.situacao === "liberada");
  if (!liberada) return;
  if (texto(f, "concluir") === "1") {
    await db.insert(schema.progresso).values({ usuarioId: u.id, aulaId }).onConflictDoNothing();
  } else {
    await db.delete(schema.progresso).where(and(eq(schema.progresso.usuarioId, u.id), eq(schema.progresso.aulaId, aulaId)));
  }
  revalidatePath("/", "layout");
}
