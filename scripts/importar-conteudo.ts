/**
 * Cria/atualiza módulos e aulas a partir de conteudo/<mentoria>.json.
 * Uso: npm run importar-conteudo -- conteudo/pentagrama.json
 * Seguro para rodar de novo: módulos são reconhecidos pelo título e aulas pelo vídeo do Panda
 * (atualiza título, duração e ordem; não apaga nada nem mexe no progresso das alunas).
 */
import { copyFileSync, mkdirSync, readFileSync, statSync } from "node:fs";
import { randomUUID } from "node:crypto";
import path from "node:path";
import { drizzle } from "drizzle-orm/postgres-js";
import { and, eq } from "drizzle-orm";
import postgres from "postgres";
import * as schema from "../src/db/schema";

type Arquivo = {
  mentoria: string;
  /** Se a mentoria/curso ainda não existir, é criado com este nome (sem testes de entrada). */
  nome?: string;
  descricao?: string;
  /** Slug da mentoria principal, se este curso for bônus dela. */
  bonusDe?: string;
  modulos: { titulo: string; descricao?: string; publicado?: boolean; aulas: { titulo: string; video: string; duracaoMin?: number; descricao?: string; publicada?: boolean; materiais?: { titulo: string; arquivo: string }[] }[] }[];
};

const TIPOS: Record<string, string> = {
  pdf: "application/pdf",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
};
const pasta = path.resolve(process.env.ARQUIVOS_DIR ?? "./dados/arquivos");

async function main() {
  const caminho = process.argv[2];
  if (!caminho) throw new Error("Informe o arquivo, ex.: conteudo/pentagrama.json");
  const dados: Arquivo = JSON.parse(readFileSync(caminho, "utf8"));
  const sql = postgres(process.env.DATABASE_URL!, { max: 1, onnotice: () => {} });
  const db = drizzle(sql, { schema });

  let [mentoria] = await db.select().from(schema.mentorias).where(eq(schema.mentorias.slug, dados.mentoria));
  if (!mentoria && dados.nome) {
    const todas = await db.select({ ordem: schema.mentorias.ordem }).from(schema.mentorias);
    [mentoria] = await db.insert(schema.mentorias).values({
      slug: dados.mentoria, nome: dados.nome, descricao: dados.descricao ?? null, temTestes: false, ativa: true,
      ordem: todas.reduce((m, x) => Math.max(m, x.ordem), 0) + 1,
    }).returning();
    console.log(`+ mentoria/curso: ${dados.nome}`);
  }
  if (mentoria && dados.bonusDe !== undefined) {
    const [pai] = await db.select().from(schema.mentorias).where(eq(schema.mentorias.slug, dados.bonusDe));
    if (!pai) throw new Error(`Mentoria principal "${dados.bonusDe}" não existe.`);
    if (mentoria.bonusDe !== pai.id) await db.update(schema.mentorias).set({ bonusDe: pai.id }).where(eq(schema.mentorias.id, mentoria.id));
  }
  if (!mentoria) throw new Error(`Mentoria "${dados.mentoria}" não existe. Rode antes: npm run criar-dono`);

  const existentes = await db.select().from(schema.modulos).where(eq(schema.modulos.mentoriaId, mentoria.id));
  let ordemModulo = existentes.reduce((m, x) => Math.max(m, x.ordem), 0);
  for (const mod of dados.modulos) {
    let [m] = existentes.filter((x) => x.titulo === mod.titulo);
    if (!m) {
      [m] = await db.insert(schema.modulos).values({ mentoriaId: mentoria.id, titulo: mod.titulo, descricao: mod.descricao ?? null, publicado: mod.publicado ?? false, ordem: ++ordemModulo }).returning();
      console.log(`+ módulo: ${m.titulo}`);
    }
    let criadas = 0, atualizadas = 0, materiais = 0, atualizadosMat = 0;
    for (const [i, a] of mod.aulas.entries()) {
      let [atual] = await db.select().from(schema.aulas).where(and(eq(schema.aulas.moduloId, m.id), eq(schema.aulas.videoUrl, a.video)));
      if (atual) {
        await db.update(schema.aulas).set({ titulo: a.titulo, duracaoMin: a.duracaoMin ?? null, ordem: (i + 1) * 10 }).where(eq(schema.aulas.id, atual.id));
        atualizadas++;
      } else {
        [atual] = await db.insert(schema.aulas).values({
          moduloId: m.id, titulo: a.titulo, videoUrl: a.video, duracaoMin: a.duracaoMin ?? null,
          descricao: a.descricao ?? null, publicada: a.publicada ?? false, ordem: (i + 1) * 10,
        }).returning();
        criadas++;
      }
      // Materiais: copia o arquivo para a pasta de arquivos; não duplica se já existir com o mesmo nome.
      // Se o arquivo do repositório mudou (nova versão), substitui o guardado.
      for (const mat of a.materiais ?? []) {
        const origem = path.join(path.dirname(path.resolve(caminho)), mat.arquivo);
        const nomeOriginal = path.basename(origem);
        const [existe] = await db.select().from(schema.materiais)
          .where(and(eq(schema.materiais.aulaId, atual.id), eq(schema.materiais.nomeOriginal, nomeOriginal)));
        if (existe) {
          const guardado = path.join(pasta, existe.arquivo);
          let igual = false;
          try { igual = readFileSync(guardado).equals(readFileSync(origem)); } catch { /* arquivo sumiu: copia de novo */ }
          if (!igual || existe.titulo !== mat.titulo) {
            if (!igual) { mkdirSync(pasta, { recursive: true }); copyFileSync(origem, guardado); }
            await db.update(schema.materiais).set({ titulo: mat.titulo, tamanho: statSync(origem).size }).where(eq(schema.materiais.id, existe.id));
            atualizadosMat++;
          }
          continue;
        }
        const ext = nomeOriginal.split(".").pop()!.toLowerCase();
        const nome = `${randomUUID()}.${ext}`;
        mkdirSync(pasta, { recursive: true });
        copyFileSync(origem, path.join(pasta, nome));
        await db.insert(schema.materiais).values({
          aulaId: atual.id, titulo: mat.titulo, arquivo: nome, nomeOriginal, tipo: TIPOS[ext] ?? "application/octet-stream", tamanho: statSync(origem).size,
        });
        materiais++;
      }
    }
    console.log(`  ${mod.titulo}: ${criadas} aulas criadas, ${atualizadas} atualizadas, ${materiais} materiais novos${atualizadosMat ? `, ${atualizadosMat} atualizados` : ""}`);
  }
  await sql.end();
}

main().catch((e) => { console.error(e.message ?? e); process.exit(1); });
