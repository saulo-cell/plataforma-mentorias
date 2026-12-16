import Link from "next/link";
import { notFound } from "next/navigation";
import { asc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { exigirLogin } from "@/lib/sessao";
import { mentoriasDe } from "@/lib/mentorias";
import { aulasConcluidas, conteudoDaMentoria, tamanhoLegivel } from "@/lib/conteudo";
import { alternarConcluida } from "@/app/actions/conteudo";
import { Icone } from "@/components/Icone";

export default async function PaginaAula({ params }: { params: Promise<{ slug: string; aulaId: string }> }) {
  const { slug, aulaId } = await params;
  const u = await exigirLogin();
  const m = (await mentoriasDe(u)).find((x) => x.slug === slug && x.situacao === "liberada");
  if (!m || !/^[0-9a-f-]{36}$/.test(aulaId)) notFound();

  const modulos = await conteudoDaMentoria(m.id, true);
  const todas = modulos.flatMap((x) => x.aulas.map((a) => ({ ...a, modulo: x.titulo })));
  const pos = todas.findIndex((a) => a.id === aulaId);
  if (pos < 0) notFound();
  const [aula] = await db.select().from(schema.aulas).where(eq(schema.aulas.id, aulaId));
  const materiais = await db.select().from(schema.materiais).where(eq(schema.materiais.aulaId, aulaId)).orderBy(asc(schema.materiais.criadoEm));
  const feitas = await aulasConcluidas(u.id, todas.map((a) => a.id));
  const concluida = feitas.has(aulaId);
  const anterior = todas[pos - 1];
  const seguinte = todas[pos + 1];

  return (
    <>
      <div className="head">
        <div>
          <Link href={`/m/${m.slug}`} className="eyebrow" style={{ textDecoration: "none" }}>← {m.nome} · {todas[pos].modulo}</Link>
          <h1>{aula.titulo}</h1>
        </div>
      </div>
      <div className="aula-layout">
        <section className="stack">
          {aula.videoUrl && (
            <div className="player">
              <iframe src={aula.videoUrl} title={aula.titulo} allow="accelerometer;gyroscope;autoplay;encrypted-media;picture-in-picture;fullscreen" allowFullScreen />
            </div>
          )}
          <div className="inline" style={{ justifyContent: "space-between" }}>
            <form action={alternarConcluida}>
              <input type="hidden" name="aulaId" value={aula.id} />
              <input type="hidden" name="concluir" value={concluida ? "0" : "1"} />
              <button className={`btn${concluida ? " ghost" : ""}`}>{concluida ? "✓ Aula concluída" : "Marcar como concluída"}</button>
            </form>
            <div className="inline">
              {anterior && <Link className="btn ghost small" href={`/m/${m.slug}/aula/${anterior.id}`}>← Anterior</Link>}
              {seguinte && <Link className="btn small" href={`/m/${m.slug}/aula/${seguinte.id}`}>Próxima aula <Icone nome="seta" /></Link>}
            </div>
          </div>
          {aula.descricao && <div className="panel texto-aula">{aula.descricao}</div>}
          {materiais.length > 0 && (
            <div className="panel stack">
              <div className="inline" style={{ justifyContent: "space-between" }}>
                <h3>Ferramentas desta aula</h3>
                <Link className="muted" style={{ fontSize: 13 }} href={`/m/${m.slug}/ferramentas`}>Ver todas as ferramentas</Link>
              </div>
              {materiais.map((mt) => (
                <a key={mt.id} className="material" href={`/arquivos/${mt.id}`}>
                  <span className="ico-box"><Icone nome="livro" /></span>
                  <span style={{ flex: 1, minWidth: 0 }}><span style={{ display: "block" }}>{mt.titulo}</span><span className="muted" style={{ fontSize: 12 }}>{tamanhoLegivel(mt.tamanho)} · baixar</span></span>
                </a>
              ))}
            </div>
          )}
        </section>
        <aside className="modulos" aria-label="Aulas da mentoria">
          {modulos.map((mod) => (
            <details key={mod.id} open={mod.aulas.some((a) => a.id === aulaId)}>
              <summary><span>{mod.titulo}</span><span className="muted num" style={{ fontSize: 13 }}>{mod.aulas.filter((a) => feitas.has(a.id)).length}/{mod.aulas.length}</span></summary>
              <ol>
                {mod.aulas.map((a) => (
                  <li key={a.id}>
                    <Link href={`/m/${m.slug}/aula/${a.id}`} className={a.id === aulaId ? "atual" : undefined} aria-current={a.id === aulaId ? "page" : undefined}>
                      <span className={`chk${feitas.has(a.id) ? " on" : ""}`} aria-hidden="true">{feitas.has(a.id) && <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><path d="M5 12l5 5 9-10" /></svg>}</span>
                      <span style={{ flex: 1 }}>{a.titulo}</span>
                    </Link>
                  </li>
                ))}
              </ol>
            </details>
          ))}
        </aside>
      </div>
    </>
  );
}
