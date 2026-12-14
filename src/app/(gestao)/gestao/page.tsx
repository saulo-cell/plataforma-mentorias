import Link from "next/link";
import { desc, eq, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { exigirGestao } from "@/lib/sessao";
import { dataHora } from "@/lib/formato";

export const metadata = { title: "Gestão" };

export default async function Painel({ searchParams }: { searchParams: Promise<{ "sem-permissao"?: string }> }) {
  const u = await exigirGestao();
  const sp = await searchParams;
  const [totais] = await db.select({
    alunas: sql<number>`count(*) filter (where ${schema.usuarios.ativo})`.mapWith(Number),
    semAcesso: sql<number>`count(*) filter (where ${schema.usuarios.senhaHash} is null and ${schema.usuarios.ativo})`.mapWith(Number),
  }).from(schema.usuarios).where(eq(schema.usuarios.papel, "aluna"));
  const porMentoria = await db.select({
    nome: schema.mentorias.nome,
    ativas: sql<number>`count(${schema.matriculas.id}) filter (where ${schema.matriculas.status} = 'ativa')`.mapWith(Number),
  }).from(schema.mentorias).leftJoin(schema.matriculas, eq(schema.matriculas.mentoriaId, schema.mentorias.id))
    .groupBy(schema.mentorias.id).orderBy(schema.mentorias.ordem);
  const ultimas = await db.select().from(schema.registroAcoes).orderBy(desc(schema.registroAcoes.criadoEm)).limit(8);

  return (
    <>
      {sp["sem-permissao"] && <p className="aviso bad">Você não tem permissão para essa área. Fale com o Saulo.</p>}
      <div className="head">
        <div><span className="eyebrow">Gestão</span><h1>Olá, {u.nome.split(" ")[0]}.</h1></div>
        <Link className="btn" href="/gestao/alunas/nova">Cadastrar aluna</Link>
      </div>
      <div className="grid g4">
        <div className="panel stat"><span className="eyebrow">Alunas ativas</span><div className="v num">{totais.alunas}</div></div>
        <div className="panel stat"><span className="eyebrow">Ainda sem 1º acesso</span><div className="v num">{totais.semAcesso}</div><div className="d">receberam o link, mas não criaram a senha</div></div>
        {porMentoria.slice(0, 2).map((m) => (
          <div key={m.nome} className="panel stat"><span className="eyebrow">{m.nome}</span><div className="v num">{m.ativas}</div><div className="d">acessos liberados</div></div>
        ))}
      </div>
      <section className="panel">
        <h3>Últimas ações</h3>
        {ultimas.length === 0 ? <p className="muted">Nada registrado ainda.</p> : (
          <div className="list">
            {ultimas.map((r) => (
              <div key={r.id}><div className="grow"><span className="t">{r.autorNome} · {r.acao}</span>{r.detalhe && <span className="s">{r.detalhe}</span>}</div><span className="muted num" style={{ fontSize: 13 }}>{dataHora(r.criadoEm)}</span></div>
            ))}
          </div>
        )}
      </section>
    </>
  );
}
