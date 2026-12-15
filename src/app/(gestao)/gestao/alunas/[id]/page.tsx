import Link from "next/link";
import { notFound } from "next/navigation";
import { and, asc, desc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { exigirGestao } from "@/lib/sessao";
import { temPermissao } from "@/lib/permissoes";
import { situacaoDaMatricula } from "@/lib/mentorias";
import { progressoPorMentoria } from "@/lib/conteudo";
import { data, dataHora } from "@/lib/formato";
import { adicionarMentoria, alterarMatricula, alternarCadastro, reenviarAcesso, salvarDadosAluna } from "@/app/actions/gestao";
import { FormAcao } from "@/components/FormAcao";

export default async function Aluna({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ nova?: string }> }) {
  const eu = await exigirGestao();
  const { id } = await params;
  const { nova } = await searchParams;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const [a] = await db.select().from(schema.usuarios).where(and(eq(schema.usuarios.id, id), eq(schema.usuarios.papel, "aluna")));
  if (!a) notFound();
  const mats = await db.select({ id: schema.matriculas.id, mentoriaId: schema.matriculas.mentoriaId, nome: schema.mentorias.nome, status: schema.matriculas.status, acessoAte: schema.matriculas.acessoAte })
    .from(schema.matriculas).innerJoin(schema.mentorias, eq(schema.mentorias.id, schema.matriculas.mentoriaId))
    .where(eq(schema.matriculas.usuarioId, id)).orderBy(asc(schema.mentorias.ordem));
  const outras = (await db.select().from(schema.mentorias).where(eq(schema.mentorias.ativa, true)).orderBy(asc(schema.mentorias.ordem)))
    .filter((m) => !mats.some((x) => x.mentoriaId === m.id));
  const historico = await db.select().from(schema.registroAcoes).where(eq(schema.registroAcoes.alvoUsuarioId, id)).orderBy(desc(schema.registroAcoes.criadoEm)).limit(20);
  const progresso = await progressoPorMentoria(id, mats.map((m) => m.mentoriaId));
  const podeAlunas = temPermissao(eu, "alunas");
  const podeAcessos = temPermissao(eu, "acessos");

  return (
    <>
      {nova && <p className="aviso ok">Aluna cadastrada.</p>}
      <div className="head">
        <div>
          <Link href="/gestao/alunas" className="eyebrow" style={{ textDecoration: "none" }}>← Alunas</Link>
          <h1>{a.nome}</h1>
          <div className="inline">
            {!a.ativo ? <span className="pill bad">Cadastro pausado</span> : a.senhaHash ? <span className="pill ok">Ativa</span> : <span className="pill warn">Aguardando 1º acesso</span>}
            <span className="muted" style={{ fontSize: 13 }}>Último acesso: {a.ultimoAcesso ? dataHora(a.ultimoAcesso) : "nunca"}</span>
          </div>
        </div>
      </div>

      <div className="grid g2">
        <section className="panel stack">
          <h3>Mentorias e acessos</h3>
          {mats.length === 0 && <p className="muted">Nenhuma mentoria liberada.</p>}
          {mats.map((m) => {
            const s = situacaoDaMatricula(m.status, m.acessoAte);
            return (
              <div key={m.id} className="stack" style={{ gap: 10, paddingTop: 12, borderTop: "1px solid var(--line)" }}>
                <div className="inline" style={{ justifyContent: "space-between" }}>
                  <b style={{ fontWeight: 400 }}>{m.nome}</b>
                  <span className={`pill ${s === "liberada" ? "ok" : "bad"}`}>{s === "liberada" ? "Liberada" : s === "bloqueada" ? "Pausada" : "Prazo encerrado"}</span>
                </div>
                <span className="muted" style={{ fontSize: 13 }}>Acesso até: {m.acessoAte ? data(m.acessoAte) : "sem prazo"}</span>
                {(() => {
                  const p = progresso.get(m.mentoriaId);
                  if (!p || !p.total) return <span className="muted" style={{ fontSize: 13 }}>Progresso: ainda não há aulas publicadas.</span>;
                  const pct = Math.round((p.feitas / p.total) * 100);
                  return (
                    <div className="stack" style={{ gap: 6 }}>
                      <span style={{ fontSize: 13 }}>Progresso: <span className="num">{p.feitas} de {p.total} aulas ({pct}%)</span></span>
                      <div className="bar"><i style={{ width: `${pct}%` }} /></div>
                    </div>
                  );
                })()}
                {podeAcessos && (
                  <div className="inline">
                    <form action={alterarMatricula}>
                      <input type="hidden" name="matriculaId" value={m.id} />
                      <input type="hidden" name="acao" value={m.status === "ativa" ? "bloquear" : "liberar"} />
                      <button className={`btn small ${m.status === "ativa" ? "danger" : ""}`}>{m.status === "ativa" ? "Pausar acesso" : "Reativar acesso"}</button>
                    </form>
                    <form action={alterarMatricula} className="inline" style={{ gap: 6 }}>
                      <input type="hidden" name="matriculaId" value={m.id} />
                      <input type="hidden" name="acao" value="prazo" />
                      <input type="date" name="acessoAte" defaultValue={m.acessoAte ?? ""} aria-label="Novo prazo" style={{ width: 160, padding: "5px 8px" }} />
                      <button className="btn ghost small">Salvar prazo</button>
                    </form>
                  </div>
                )}
              </div>
            );
          })}
          {podeAcessos && outras.length > 0 && (
            <FormAcao acao={adicionarMentoria} botao="Liberar mentoria" classeBotao="btn ghost small" className="stack">
              <input type="hidden" name="id" value={a.id} />
              <div className="row" style={{ paddingTop: 12, borderTop: "1px solid var(--line)" }}>
                <label>Liberar outra mentoria<select name="mentoriaId">{outras.map((m) => <option key={m.id} value={m.id}>{m.nome}</option>)}</select></label>
                <label>Acesso até<input type="date" name="acessoAte" /></label>
              </div>
            </FormAcao>
          )}
        </section>

        <section className="panel stack">
          <h3>Acesso à plataforma</h3>
          <p className="muted" style={{ fontSize: 14 }}>
            {a.senhaHash ? "A aluna já criou a senha. Se ela esqueceu, pode usar “Esqueci minha senha” na tela de entrada, ou você envia um novo link." : "A aluna ainda não criou a senha. Você pode reenviar o e-mail ou copiar o link e mandar por WhatsApp."}
          </p>
          {podeAlunas && (
            <FormAcao acao={reenviarAcesso} botao="Enviar novo link de acesso" classeBotao="btn ghost">
              <input type="hidden" name="id" value={a.id} />
            </FormAcao>
          )}
          {podeAcessos && (
            <form action={alternarCadastro} style={{ marginTop: "auto" }}>
              <input type="hidden" name="id" value={a.id} />
              <input type="hidden" name="ativar" value={a.ativo ? "0" : "1"} />
              <button className={`btn small ${a.ativo ? "danger" : ""}`}>{a.ativo ? "Pausar cadastro inteiro" : "Reativar cadastro"}</button>
            </form>
          )}
        </section>
      </div>

      {podeAlunas && (
        <section className="panel" style={{ maxWidth: 760 }}>
          <h3>Dados da aluna</h3>
          <FormAcao acao={salvarDadosAluna} botao="Salvar dados" classeBotao="btn ghost">
            <input type="hidden" name="id" value={a.id} />
            <div className="row">
              <label>Nome completo<input type="text" name="nome" defaultValue={a.nome} required /></label>
              <label>E-mail<input type="email" name="email" defaultValue={a.email} required /></label>
            </div>
            <div className="row">
              <label>WhatsApp<input type="tel" name="telefone" defaultValue={a.telefone ?? ""} /></label>
              <label>Empresa<input type="text" name="empresa" defaultValue={a.empresa ?? ""} /></label>
            </div>
          </FormAcao>
        </section>
      )}

      <section className="panel">
        <h3>Histórico</h3>
        {historico.length === 0 ? <p className="muted">Nada registrado.</p> : (
          <div className="list">{historico.map((r) => (
            <div key={r.id}><div className="grow"><span className="t">{r.acao}</span><span className="s">{r.autorNome}{r.detalhe ? ` · ${r.detalhe}` : ""}</span></div><span className="muted num" style={{ fontSize: 13 }}>{dataHora(r.criadoEm)}</span></div>
          ))}</div>
        )}
      </section>
    </>
  );
}
