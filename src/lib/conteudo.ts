import "server-only";
import { randomUUID } from "node:crypto";
import { mkdir, writeFile, unlink } from "node:fs/promises";
import path from "node:path";
import { and, asc, eq, inArray } from "drizzle-orm";
import { db, schema } from "@/db";

/**
 * Aceita o que o Saulo colar do Panda Video (o link do player ou o código <iframe> inteiro)
 * e devolve só o endereço do player. Só aceita players do Panda.
 */
export function lerVideoPanda(entrada: string): { url: string | null; erro?: string } {
  const texto = entrada.trim();
  if (!texto) return { url: null };
  const src = texto.match(/src\s*=\s*["']([^"']+)["']/i)?.[1] ?? texto;
  let u: URL;
  try {
    u = new URL(src.replace(/&amp;/g, "&"));
  } catch {
    return { url: null, erro: "Não reconheci o link do vídeo. Cole o link do player ou o código de incorporação do Panda." };
  }
  const panda = u.hostname === "pandavideo.com.br" || u.hostname.endsWith(".pandavideo.com.br") || u.hostname.endsWith(".pandavideo.com");
  if (u.protocol !== "https:" || !panda) {
    return { url: null, erro: "O vídeo precisa ser do Panda Video (link do player ou código de incorporação)." };
  }
  return { url: u.toString() };
}

export type AulaResumo = { id: string; titulo: string; duracaoMin: number | null; publicada: boolean; ordem: number };
export type ModuloComAulas = typeof schema.modulos.$inferSelect & { aulas: AulaResumo[] };

/** Módulos e aulas de uma mentoria, na ordem. Para a aluna, só o que está publicado. */
export async function conteudoDaMentoria(mentoriaId: string, somentePublicado: boolean): Promise<ModuloComAulas[]> {
  const mods = await db.select().from(schema.modulos)
    .where(somentePublicado ? and(eq(schema.modulos.mentoriaId, mentoriaId), eq(schema.modulos.publicado, true)) : eq(schema.modulos.mentoriaId, mentoriaId))
    .orderBy(asc(schema.modulos.ordem), asc(schema.modulos.criadoEm));
  if (!mods.length) return [];
  const aulas = await db.select({
    id: schema.aulas.id, moduloId: schema.aulas.moduloId, titulo: schema.aulas.titulo,
    duracaoMin: schema.aulas.duracaoMin, publicada: schema.aulas.publicada, ordem: schema.aulas.ordem,
  }).from(schema.aulas)
    .where(somentePublicado ? and(inArray(schema.aulas.moduloId, mods.map((m) => m.id)), eq(schema.aulas.publicada, true)) : inArray(schema.aulas.moduloId, mods.map((m) => m.id)))
    .orderBy(asc(schema.aulas.ordem), asc(schema.aulas.criadoEm));
  return mods
    .map((m) => ({ ...m, aulas: aulas.filter((a) => a.moduloId === m.id) }))
    .filter((m) => !somentePublicado || m.aulas.length > 0);
}

export async function aulasConcluidas(usuarioId: string, aulaIds: string[]): Promise<Set<string>> {
  if (!aulaIds.length) return new Set();
  const linhas = await db.select({ aulaId: schema.progresso.aulaId }).from(schema.progresso)
    .where(and(eq(schema.progresso.usuarioId, usuarioId), inArray(schema.progresso.aulaId, aulaIds)));
  return new Set(linhas.map((l) => l.aulaId));
}

/** Percentual de aulas publicadas concluídas por aluna em cada mentoria. */
export async function progressoPorMentoria(usuarioId: string, mentoriaIds: string[]) {
  const resultado = new Map<string, { feitas: number; total: number }>();
  for (const id of mentoriaIds) {
    const aulas = (await conteudoDaMentoria(id, true)).flatMap((m) => m.aulas.map((a) => a.id));
    const feitas = (await aulasConcluidas(usuarioId, aulas)).size;
    resultado.set(id, { feitas, total: aulas.length });
  }
  return resultado;
}

// ===== Arquivos dos materiais =====

export function pastaArquivos() {
  return path.resolve(process.env.ARQUIVOS_DIR ?? "./dados/arquivos");
}

const EXTENSOES = new Set(["pdf", "doc", "docx", "xls", "xlsx", "ppt", "pptx", "csv", "txt", "png", "jpg", "jpeg", "mp3", "m4a", "zip"]);
export const LIMITE_MB = 50;

export async function guardarArquivo(arquivo: File): Promise<{ nome: string; erro?: undefined } | { erro: string }> {
  const ext = (arquivo.name.split(".").pop() ?? "").toLowerCase();
  if (!EXTENSOES.has(ext)) return { erro: `Tipo de arquivo não aceito (.${ext}). Use PDF, Word, Excel, PowerPoint, imagem, áudio ou ZIP.` };
  if (arquivo.size > LIMITE_MB * 1024 * 1024) return { erro: `O arquivo passa de ${LIMITE_MB} MB.` };
  if (arquivo.size === 0) return { erro: "O arquivo está vazio." };
  const nome = `${randomUUID()}.${ext}`;
  await mkdir(pastaArquivos(), { recursive: true });
  await writeFile(path.join(pastaArquivos(), nome), Buffer.from(await arquivo.arrayBuffer()));
  return { nome };
}

export async function apagarArquivo(nome: string) {
  if (!/^[0-9a-f-]{36}\.[a-z0-9]+$/.test(nome)) return;
  await unlink(path.join(pastaArquivos(), nome)).catch(() => {});
}

export function tamanhoLegivel(bytes: number) {
  return bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1).replace(".", ",")} MB`;
}
