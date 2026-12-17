import "server-only";
import { and, asc, eq, inArray } from "drizzle-orm";
import { db, schema } from "@/db";
import type { UsuarioLogado } from "./sessao";

export type MentoriaDaAluna = {
  id: string; slug: string; nome: string; descricao: string | null; temTestes: boolean;
  situacao: "liberada" | "bloqueada" | "expirada"; acessoAte: string | null;
};

function hojeISO() {
  return new Date().toLocaleDateString("sv-SE", { timeZone: "America/Sao_Paulo" });
}

export function situacaoDaMatricula(status: "ativa" | "bloqueada", acessoAte: string | null): MentoriaDaAluna["situacao"] {
  if (status === "bloqueada") return "bloqueada";
  if (acessoAte && acessoAte < hojeISO()) return "expirada";
  return "liberada";
}

/** Mentorias que a pessoa enxerga. Dono e admins veem todas (visão de aluna para conferência). */
export async function mentoriasDe(u: UsuarioLogado): Promise<MentoriaDaAluna[]> {
  if (u.papel !== "aluna") {
    const todas = await db.select().from(schema.mentorias).where(eq(schema.mentorias.ativa, true)).orderBy(asc(schema.mentorias.ordem), asc(schema.mentorias.nome));
    return todas.map((m) => ({ id: m.id, slug: m.slug, nome: m.nome, descricao: m.descricao, temTestes: m.temTestes, situacao: "liberada", acessoAte: null }));
  }
  const linhas = await db
    .select({ m: schema.mentorias, status: schema.matriculas.status, acessoAte: schema.matriculas.acessoAte })
    .from(schema.matriculas)
    .innerJoin(schema.mentorias, eq(schema.mentorias.id, schema.matriculas.mentoriaId))
    .where(eq(schema.matriculas.usuarioId, u.id))
    .orderBy(asc(schema.mentorias.ordem), asc(schema.mentorias.nome));
  const proprias: MentoriaDaAluna[] = linhas
    .filter((l) => l.m.ativa)
    .map((l) => ({
      id: l.m.id, slug: l.m.slug, nome: l.m.nome, descricao: l.m.descricao, temTestes: l.m.temTestes,
      situacao: situacaoDaMatricula(l.status, l.acessoAte), acessoAte: l.acessoAte,
    }));
  if (!proprias.length) return proprias;
  // Bônus: quem tem acesso à mentoria principal também vê os cursos bônus dela,
  // com a mesma situação e o mesmo prazo (a não ser que tenha acesso próprio ao bônus).
  const bonus = await db.select().from(schema.mentorias)
    .where(and(eq(schema.mentorias.ativa, true), inArray(schema.mentorias.bonusDe, proprias.map((p) => p.id))))
    .orderBy(asc(schema.mentorias.ordem), asc(schema.mentorias.nome));
  const resultado = [...proprias];
  for (const b of bonus) {
    if (resultado.some((r) => r.id === b.id)) continue;
    const pai = proprias.find((p) => p.id === b.bonusDe)!;
    const item: MentoriaDaAluna = { id: b.id, slug: b.slug, nome: b.nome, descricao: b.descricao, temTestes: false, situacao: pai.situacao, acessoAte: pai.acessoAte };
    // Logo depois da mentoria principal (e dos bônus dela que já entraram).
    let pos = resultado.findIndex((r) => r.id === pai.id) + 1;
    while (pos < resultado.length && bonus.some((x) => x.id === resultado[pos].id && x.bonusDe === pai.id)) pos++;
    resultado.splice(pos, 0, item);
  }
  return resultado;
}
