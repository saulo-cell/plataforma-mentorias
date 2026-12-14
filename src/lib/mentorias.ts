import "server-only";
import { asc, eq } from "drizzle-orm";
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
  return linhas
    .filter((l) => l.m.ativa)
    .map((l) => ({
      id: l.m.id, slug: l.m.slug, nome: l.m.nome, descricao: l.m.descricao, temTestes: l.m.temTestes,
      situacao: situacaoDaMatricula(l.status, l.acessoAte), acessoAte: l.acessoAte,
    }));
}
