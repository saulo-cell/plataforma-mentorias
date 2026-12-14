import Link from "next/link";
import { desc } from "drizzle-orm";
import { db, schema } from "@/db";
import { exigirGestao } from "@/lib/sessao";
import { dataHora } from "@/lib/formato";

export const metadata = { title: "Registro de ações" };

export default async function Registro() {
  await exigirGestao();
  const linhas = await db.select().from(schema.registroAcoes).orderBy(desc(schema.registroAcoes.criadoEm)).limit(300);
  return (
    <>
      <div className="head"><div><span className="eyebrow">Gestão</span><h1>Registro de ações</h1><p className="muted">Quem fez o quê, e quando. Mostra as 300 mais recentes.</p></div></div>
      {linhas.length === 0 ? <p className="vazio">Nada registrado ainda.</p> : (
        <div className="panel table-wrap">
          <table>
            <thead><tr><th>Quando</th><th>Quem</th><th>Ação</th><th>Detalhe</th></tr></thead>
            <tbody>{linhas.map((r) => (
              <tr key={r.id}>
                <td className="muted num">{dataHora(r.criadoEm)}</td>
                <td>{r.autorNome}</td>
                <td>{r.alvoUsuarioId ? <Link href={`/gestao/alunas/${r.alvoUsuarioId}`}>{r.acao}</Link> : r.acao}</td>
                <td className="muted">{r.detalhe ?? ""}</td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      )}
    </>
  );
}
