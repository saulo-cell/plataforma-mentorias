import Link from "next/link";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { exigirGestao } from "@/lib/sessao";
import { conteudoDaMentoria } from "@/lib/conteudo";
import { criarAula, excluirModulo, moverAula, moverModulo, salvarModulo } from "@/app/actions/conteudo";
import { FormAcao } from "@/components/FormAcao";
import { Excluir, Mover } from "@/components/Excluir";

export const metadata = { title: "Conteúdo da mentoria" };

export default async function ConteudoMentoria({ params }: { params: Promise<{ id: string }> }) {
  await exigirGestao("cursos");
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const [m] = await db.select().from(schema.mentorias).where(eq(schema.mentorias.id, id));
  if (!m) notFound();
  const modulos = await conteudoDaMentoria(id, false);
  const totalAulas = modulos.reduce((s, x) => s + x.aulas.length, 0);
  const publicadas = modulos.reduce((s, x) => s + (x.publicado ? x.aulas.filter((a) => a.publicada).length : 0), 0);

  return (
    <>
      <div className="head">
        <div>
          <Link href="/gestao/mentorias" className="eyebrow" style={{ textDecoration: "none" }}>← Mentorias</Link>
          <h1>{m.nome}</h1>
          <p className="muted">{modulos.length} módulos · {totalAulas} aulas · {publicadas} visíveis para as alunas</p>
        </div>
        <Link className="btn ghost" href={`/m/${m.slug}`}>Ver como aluna</Link>
      </div>
      <p className="aviso gold" style={{ fontSize: 14 }}>
        A aluna só vê aulas <b>publicadas</b> dentro de módulos <b>publicados</b>. Use isso para preparar o conteúdo com calma e liberar quando estiver pronto.
      </p>

      {modulos.length === 0 && <p className="vazio">Nenhum módulo ainda. Crie o primeiro abaixo.</p>}

      {modulos.map((mod, i) => (
        <section key={mod.id} className="modulo-g">
          <div className="topo">
            <div className="stack" style={{ gap: 4 }}>
              <span className="eyebrow">Módulo {i + 1}</span>
              <h2>{mod.titulo} {!mod.publicado && <span className="pill warn">Rascunho</span>}</h2>
              {mod.descricao && <p className="muted" style={{ fontSize: 14 }}>{mod.descricao}</p>}
            </div>
            <Mover acao={moverModulo} id={mod.id} primeiro={i === 0} ultimo={i === modulos.length - 1} />
          </div>

          <div className="stack" style={{ gap: 8 }}>
            {mod.aulas.length === 0 && <p className="muted" style={{ fontSize: 14 }}>Nenhuma aula neste módulo.</p>}
            {mod.aulas.map((a, j) => (
              <div key={a.id} className="aula-g">
                <span className="muted num" style={{ width: 22 }}>{j + 1}</span>
                <div className="grow">
                  <Link href={`/gestao/aulas/${a.id}`}>{a.titulo}</Link>
                  {a.duracaoMin ? <span className="muted" style={{ fontSize: 13 }}> · {a.duracaoMin} min</span> : null}
                </div>
                {a.publicada ? <span className="pill ok">Publicada</span> : <span className="pill warn">Rascunho</span>}
                <Mover acao={moverAula} id={a.id} primeiro={j === 0} ultimo={j === mod.aulas.length - 1} />
              </div>
            ))}
          </div>

          <FormAcao acao={criarAula} botao="Adicionar aula" classeBotao="btn small" className="inline">
            <input type="hidden" name="moduloId" value={mod.id} />
            <input type="text" name="titulo" placeholder="Título da nova aula" aria-label="Título da nova aula" required style={{ maxWidth: 360 }} />
          </FormAcao>

          <details>
            <summary className="muted" style={{ cursor: "pointer", fontSize: 14 }}>Editar módulo</summary>
            <div className="stack" style={{ marginTop: 12 }}>
              <FormAcao acao={salvarModulo} botao="Salvar módulo" classeBotao="btn ghost small">
                <input type="hidden" name="id" value={mod.id} />
                <label>Título<input type="text" name="titulo" defaultValue={mod.titulo} required /></label>
                <label>Descrição<textarea name="descricao" rows={2} defaultValue={mod.descricao ?? ""} /></label>
                <label className="check"><input type="checkbox" name="publicado" defaultChecked={mod.publicado} /> Módulo publicado (visível para as alunas)</label>
              </FormAcao>
              <Excluir acao={excluirModulo} id={mod.id} rotulo="Excluir módulo" aviso={`Isto apaga o módulo, as ${mod.aulas.length} aulas dele, os materiais e o progresso das alunas nessas aulas.`} />
            </div>
          </details>
        </section>
      ))}

      <section className="panel" style={{ maxWidth: 760 }}>
        <h3>Novo módulo</h3>
        <FormAcao acao={salvarModulo} botao="Criar módulo">
          <input type="hidden" name="mentoriaId" value={m.id} />
          <label>Título<input type="text" name="titulo" placeholder="ex.: Módulo 1 · Clareza de Direção" required /></label>
          <label>Descrição (opcional)<textarea name="descricao" rows={2} /></label>
          <label className="check"><input type="checkbox" name="publicado" /> Já publicar (as alunas veem assim que houver aula publicada)</label>
        </FormAcao>
      </section>
    </>
  );
}
