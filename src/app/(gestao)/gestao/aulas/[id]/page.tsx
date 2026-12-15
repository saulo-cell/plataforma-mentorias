import Link from "next/link";
import { notFound } from "next/navigation";
import { asc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { exigirGestao } from "@/lib/sessao";
import { LIMITE_MB, tamanhoLegivel } from "@/lib/conteudo";
import { enviarMaterial, excluirAula, excluirMaterial, salvarAula } from "@/app/actions/conteudo";
import { FormAcao } from "@/components/FormAcao";
import { Excluir } from "@/components/Excluir";

export const metadata = { title: "Editar aula" };

export default async function EditarAula({ params }: { params: Promise<{ id: string }> }) {
  await exigirGestao("cursos");
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const [linha] = await db.select({ aula: schema.aulas, modulo: schema.modulos, mentoria: schema.mentorias })
    .from(schema.aulas)
    .innerJoin(schema.modulos, eq(schema.modulos.id, schema.aulas.moduloId))
    .innerJoin(schema.mentorias, eq(schema.mentorias.id, schema.modulos.mentoriaId))
    .where(eq(schema.aulas.id, id));
  if (!linha) notFound();
  const { aula, modulo, mentoria } = linha;
  const materiais = await db.select().from(schema.materiais).where(eq(schema.materiais.aulaId, id)).orderBy(asc(schema.materiais.criadoEm));

  return (
    <>
      <div className="head">
        <div>
          <Link href={`/gestao/mentorias/${mentoria.id}`} className="eyebrow" style={{ textDecoration: "none" }}>← {mentoria.nome} · {modulo.titulo}</Link>
          <h1>{aula.titulo}</h1>
          <div className="inline">{aula.publicada ? <span className="pill ok">Publicada</span> : <span className="pill warn">Rascunho</span>}
            {!modulo.publicado && <span className="muted" style={{ fontSize: 13 }}>O módulo ainda é rascunho: as alunas não veem esta aula.</span>}</div>
        </div>
        {aula.publicada && modulo.publicado && <Link className="btn ghost" href={`/m/${mentoria.slug}/aula/${aula.id}`}>Ver como aluna</Link>}
      </div>

      <div className="aula-layout">
        <section className="panel">
          <FormAcao acao={salvarAula} botao="Salvar aula">
            <input type="hidden" name="id" value={aula.id} />
            <label>Título<input type="text" name="titulo" defaultValue={aula.titulo} required /></label>
            <label>Vídeo do Panda (cole o link do player ou o código de incorporação)
              <textarea name="video" rows={3} defaultValue={aula.videoUrl ?? ""} placeholder='https://player-vz-....tv.pandavideo.com.br/embed/?v=...' />
            </label>
            {aula.videoUrl && (
              <div className="player"><iframe src={aula.videoUrl} title={aula.titulo} allow="accelerometer;gyroscope;autoplay;encrypted-media;picture-in-picture;fullscreen" allowFullScreen /></div>
            )}
            <div className="row">
              <label>Duração (minutos)<input type="text" inputMode="numeric" name="duracaoMin" defaultValue={aula.duracaoMin ?? ""} /></label>
            </div>
            <label>Texto da aula (resumo, exercício, orientações)<textarea name="descricao" rows={7} defaultValue={aula.descricao ?? ""} /></label>
            <label className="check"><input type="checkbox" name="publicada" defaultChecked={aula.publicada} /> Aula publicada (visível para as alunas)</label>
          </FormAcao>
        </section>

        <div className="stack">
          <section className="panel stack">
            <h3>Materiais da aula</h3>
            {materiais.length === 0 && <p className="muted" style={{ fontSize: 14 }}>Nenhum material ainda.</p>}
            {materiais.map((m) => (
              <div key={m.id} className="stack" style={{ gap: 6 }}>
                <a className="material" href={`/arquivos/${m.id}`}>
                  <span className="grow" style={{ flex: 1, minWidth: 0 }}><span className="t">{m.titulo}</span><span className="s muted" style={{ display: "block", fontSize: 12 }}>{m.nomeOriginal} · {tamanhoLegivel(m.tamanho)}</span></span>
                </a>
                <Excluir acao={excluirMaterial} id={m.id} rotulo="Remover" aviso="O arquivo deixa de aparecer para as alunas." />
              </div>
            ))}
            <FormAcao acao={enviarMaterial} botao="Enviar material" classeBotao="btn ghost small">
              <input type="hidden" name="aulaId" value={aula.id} />
              <label>Nome que a aluna vê (opcional)<input type="text" name="titulo" /></label>
              <label>Arquivo (até {LIMITE_MB} MB)<input type="file" name="arquivo" required /></label>
            </FormAcao>
          </section>
          <section className="panel stack">
            <h3>Excluir aula</h3>
            <Excluir acao={excluirAula} id={aula.id} rotulo="Excluir aula" aviso="Apaga a aula, os materiais e o progresso das alunas nela." />
          </section>
        </div>
      </div>
    </>
  );
}
