import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import path from "node:path";
import { Readable } from "node:stream";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { usuarioAtual } from "@/lib/sessao";
import { mentoriasDe } from "@/lib/mentorias";
import { pastaArquivos } from "@/lib/conteudo";

/** Download de material: só para quem tem acesso liberado à mentoria (ou para a Gestão). */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const u = await usuarioAtual();
  if (!u) return new Response("Faça login para baixar este material.", { status: 401 });
  if (!/^[0-9a-f-]{36}$/.test(id)) return new Response("Não encontrado", { status: 404 });

  const [linha] = await db.select({ mat: schema.materiais, mentoriaId: schema.modulos.mentoriaId, aulaPublicada: schema.aulas.publicada, moduloPublicado: schema.modulos.publicado })
    .from(schema.materiais)
    .innerJoin(schema.aulas, eq(schema.aulas.id, schema.materiais.aulaId))
    .innerJoin(schema.modulos, eq(schema.modulos.id, schema.aulas.moduloId))
    .where(eq(schema.materiais.id, id));
  if (!linha) return new Response("Não encontrado", { status: 404 });

  if (u.papel === "aluna") {
    const liberada = (await mentoriasDe(u)).some((m) => m.id === linha.mentoriaId && m.situacao === "liberada");
    if (!liberada || !linha.aulaPublicada || !linha.moduloPublicado) return new Response("Não encontrado", { status: 404 });
  }

  const caminho = path.join(pastaArquivos(), linha.mat.arquivo);
  const info = await stat(caminho).catch(() => null);
  if (!info) return new Response("Arquivo não encontrado no servidor.", { status: 404 });
  const nome = encodeURIComponent(linha.mat.nomeOriginal);
  return new Response(Readable.toWeb(createReadStream(caminho)) as ReadableStream, {
    headers: {
      "Content-Type": linha.mat.tipo,
      "Content-Length": String(info.size),
      "Content-Disposition": `attachment; filename*=UTF-8''${nome}`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
