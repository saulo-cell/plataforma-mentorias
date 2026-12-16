/**
 * Cria/atualiza módulos e aulas a partir de conteudo/<mentoria>.json.
 * Uso: npm run importar-conteudo -- conteudo/pentagrama.json
 * Seguro para rodar de novo: módulos são reconhecidos pelo título e aulas pelo vídeo do Panda
 * (atualiza título, duração e ordem; não apaga nada nem mexe no progresso das alunas).
 */
import { readFileSync } from "node:fs";
import { drizzle } from "drizzle-orm/postgres-js";
import { and, eq } from "drizzle-orm";
import postgres from "postgres";
import * as schema from "../src/db/schema";

type Arquivo = {
  mentoria: string;
  modulos: { titulo: string; descricao?: string; publicado?: boolean; aulas: { titulo: string; video: string; duracaoMin?: number; descricao?: string; publicada?: boolean }[] }[];
};

async function main() {
  const caminho = process.argv[2];
  if (!caminho) throw new Error("Informe o arquivo, ex.: conteudo/pentagrama.json");
  const dados: Arquivo = JSON.parse(readFileSync(caminho, "utf8"));
  const sql = postgres(process.env.DATABASE_URL!, { max: 1, onnotice: () => {} });
  const db = drizzle(sql, { schema });

  const [mentoria] = await db.select().from(schema.mentorias).where(eq(schema.mentorias.slug, dados.mentoria));
  if (!mentoria) throw new Error(`Mentoria "${dados.mentoria}" não existe. Rode antes: npm run criar-dono`);

  const existentes = await db.select().from(schema.modulos).where(eq(schema.modulos.mentoriaId, mentoria.id));
  let ordemModulo = existentes.reduce((m, x) => Math.max(m, x.ordem), 0);
  for (const mod of dados.modulos) {
    let [m] = existentes.filter((x) => x.titulo === mod.titulo);
    if (!m) {
      [m] = await db.insert(schema.modulos).values({ mentoriaId: mentoria.id, titulo: mod.titulo, descricao: mod.descricao ?? null, publicado: mod.publicado ?? false, ordem: ++ordemModulo }).returning();
      console.log(`+ módulo: ${m.titulo}`);
    }
    let criadas = 0, atualizadas = 0;
    for (const [i, a] of mod.aulas.entries()) {
      const [atual] = await db.select().from(schema.aulas).where(and(eq(schema.aulas.moduloId, m.id), eq(schema.aulas.videoUrl, a.video)));
      if (atual) {
        await db.update(schema.aulas).set({ titulo: a.titulo, duracaoMin: a.duracaoMin ?? null, ordem: (i + 1) * 10 }).where(eq(schema.aulas.id, atual.id));
        atualizadas++;
      } else {
        await db.insert(schema.aulas).values({
          moduloId: m.id, titulo: a.titulo, videoUrl: a.video, duracaoMin: a.duracaoMin ?? null,
          descricao: a.descricao ?? null, publicada: a.publicada ?? false, ordem: (i + 1) * 10,
        });
        criadas++;
      }
    }
    console.log(`  ${mod.titulo}: ${criadas} aulas criadas, ${atualizadas} atualizadas`);
  }
  await sql.end();
}

main().catch((e) => { console.error(e.message ?? e); process.exit(1); });
