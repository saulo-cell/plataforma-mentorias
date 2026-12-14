import Link from "next/link";
import { and, asc, eq, ilike, inArray, or, type SQL } from "drizzle-orm";
import { db, schema } from "@/db";
import { exigirGestao } from "@/lib/sessao";
import { situacaoDaMatricula } from "@/lib/mentorias";
import { dataHora } from "@/lib/formato";

export const metadata = { title: "Alunas" };

export default async function Alunas({ searchParams }: { searchParams: Promise<{ q?: string; mentoria?: string }> }) {
  await exigirGestao();
  const { q = "", mentoria = "" } = await searchParams;
  const mentorias = await db.select().from(schema.mentorias).orderBy(asc(schema.mentorias.ordem));
  const filtros: SQL[] = [eq(schema.usuarios.papel, "aluna")];
  if (q) filtros.push(or(ilike(schema.usuarios.nome, `%${q}%`), ilike(schema.usuarios.email, `%${q}%`), ilike(schema.usuarios.empresa, `%${q}%`))!);
  if (mentoria) {
    const ids = db.select({ id: schema.matriculas.usuarioId }).from(schema.matriculas).where(eq(schema.matriculas.mentoriaId, mentoria));
    filtros.push(inArray(schema.usuarios.id, ids));
  }
  const alunas = await db.select().from(schema.usuarios).where(and(...filtros)).orderBy(asc(schema.usuarios.nome));
  const mats = alunas.length ? await db.select({ usuarioId: schema.matriculas.usuarioId, nome: schema.mentorias.nome, status: schema.matriculas.status, acessoAte: schema.matriculas.acessoAte })
    .from(schema.matriculas).innerJoin(schema.mentorias, eq(schema.mentorias.id, schema.matriculas.mentoriaId))
    .where(inArray(schema.matriculas.usuarioId, alunas.map((a) => a.id))) : [];

  return (
    <>
      <div className="head">
        <div><span className="eyebrow">Gestão</span><h1>Alunas</h1></div>
        <Link className="btn" href="/gestao/alunas/nova">Cadastrar aluna</Link>
      </div>
      <form className="inline" role="search">
        <input type="search" name="q" defaultValue={q} placeholder="Buscar por nome, e-mail ou empresa" style={{ maxWidth: 340 }} />
        <select name="mentoria" defaultValue={mentoria} style={{ maxWidth: 240 }}>
          <option value="">Todas as mentorias</option>
          {mentorias.map((m) => <option key={m.id} value={m.id}>{m.nome}</option>)}
        </select>
        <button className="btn ghost" type="submit">Filtrar</button>
      </form>
      {alunas.length === 0 ? <p className="vazio">Nenhuma aluna encontrada.</p> : (
        <div className="panel table-wrap">
          <table>
            <thead><tr><th>Nome</th><th>Mentorias</th><th>Situação</th><th>Último acesso</th></tr></thead>
            <tbody>
              {alunas.map((a) => {
                const minhas = mats.filter((m) => m.usuarioId === a.id);
                return (
                  <tr key={a.id}>
                    <td><Link href={`/gestao/alunas/${a.id}`} style={{ color: "var(--fg)", textDecoration: "none" }}><b style={{ fontWeight: 400 }}>{a.nome}</b><br /><span className="muted" style={{ fontSize: 13 }}>{a.email}</span></Link></td>
                    <td><div className="inline" style={{ gap: 6 }}>{minhas.length ? minhas.map((m) => {
                      const s = situacaoDaMatricula(m.status, m.acessoAte);
                      return <span key={m.nome} className={`pill ${s === "liberada" ? "gold" : "bad"}`}>{m.nome}{s !== "liberada" ? " (pausada)" : ""}</span>;
                    }) : <span className="muted">—</span>}</div></td>
                    <td>{!a.ativo ? <span className="pill bad">Pausada</span> : a.senhaHash ? <span className="pill ok">Ativa</span> : <span className="pill warn">Aguardando 1º acesso</span>}</td>
                    <td className="muted num">{a.ultimoAcesso ? dataHora(a.ultimoAcesso) : "—"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
