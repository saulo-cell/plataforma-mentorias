import "server-only";
import { db, schema } from "@/db";
import type { UsuarioLogado } from "./sessao";

export async function registrar(
  autor: Pick<UsuarioLogado, "id" | "nome"> | null,
  acao: string,
  opcoes: { alvoUsuarioId?: string; detalhe?: string } = {},
) {
  await db.insert(schema.registroAcoes).values({
    autorId: autor?.id ?? null,
    autorNome: autor?.nome ?? "Sistema",
    acao,
    alvoUsuarioId: opcoes.alvoUsuarioId ?? null,
    detalhe: opcoes.detalhe ?? null,
  });
}
