import Link from "next/link";
import { notFound } from "next/navigation";
import { exigirLogin } from "@/lib/sessao";
import { mentoriasDe } from "@/lib/mentorias";
import { aulasConcluidas, conteudoDaMentoria } from "@/lib/conteudo";
import { Icone } from "@/components/Icone";

function Check({ on }: { on: boolean }) {
  return <span className={`chk${on ? " on" : ""}`} aria-hidden="true">{on && <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><path d="M5 12l5 5 9-10" /></svg>}</span>;
}

export default async function PaginaMentoria({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const u = await exigirLogin();
  const m = (await mentoriasDe(u)).find((x) => x.slug === slug);
  // Quem não tem acesso não fica sabendo que a mentoria existe.
  if (!m) notFound();
  if (m.situacao !== "liberada") {
    return (
      <div className="panel stack">
        <h1>{m.nome}</h1>
        <p className="muted">Seu acesso a esta mentoria está {m.situacao === "bloqueada" ? "pausado" : "encerrado"}. Se tiver qualquer dúvida, fale com o Saulo.</p>
        <Link className="btn ghost" href="/inicio" style={{ alignSelf: "flex-start" }}>Voltar ao início</Link>
      </div>
    );
  }
  const modulos = await conteudoDaMentoria(m.id, true);
  const todas = modulos.flatMap((x) => x.aulas);
  const feitas = await aulasConcluidas(u.id, todas.map((a) => a.id));
  const pct = todas.length ? Math.round((feitas.size / todas.length) * 100) : 0;
  const proxima = todas.find((a) => !feitas.has(a.id)) ?? todas[0];

  return (
    <>
      <div className="head">
        <div>
          <span className="eyebrow">Mentoria</span>
          <h1>{m.nome}</h1>
          {m.descricao && <p className="muted">{m.descricao}</p>}
        </div>
        {proxima && (
          <Link className="btn" href={`/m/${m.slug}/aula/${proxima.id}`}>
            {feitas.size === 0 ? "Começar" : feitas.size === todas.length ? "Rever aulas" : "Continuar de onde parei"} <Icone nome="seta" />
          </Link>
        )}
      </div>

      <div className="grid g-main">
        <section className="stack">
          {todas.length > 0 && (
            <div className="panel stack" style={{ gap: 10 }}>
              <div className="inline" style={{ justifyContent: "space-between" }}>
                <span className="eyebrow">Seu progresso</span>
                <span className="num">{feitas.size} de {todas.length} aulas · {pct}%</span>
              </div>
              <div className="bar" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}><i style={{ width: `${pct}%` }} /></div>
            </div>
          )}
          {modulos.length === 0 ? (
            <p className="vazio">As aulas desta mentoria aparecem aqui em breve.</p>
          ) : (
            <div className="modulos">
              {modulos.map((mod, i) => {
                const f = mod.aulas.filter((a) => feitas.has(a.id)).length;
                return (
                  <details key={mod.id} open={i === 0 || mod.aulas.some((a) => a.id === proxima?.id)}>
                    <summary>
                      <span><span className="eyebrow" style={{ display: "block" }}>{/^b[oô]nus/i.test(mod.titulo) ? "Bônus" : `Módulo ${i + 1}`}</span>{mod.titulo}</span>
                      <span className="muted num" style={{ fontSize: 13, whiteSpace: "nowrap" }}>{f}/{mod.aulas.length}</span>
                    </summary>
                    {mod.descricao && <p className="muted" style={{ fontSize: 14, padding: "0 14px 8px" }}>{mod.descricao}</p>}
                    <ol>
                      {mod.aulas.map((a) => (
                        <li key={a.id}>
                          <Link href={`/m/${m.slug}/aula/${a.id}`}>
                            <Check on={feitas.has(a.id)} />
                            <span style={{ flex: 1 }}>{a.titulo}</span>
                            {a.duracaoMin ? <span className="muted num" style={{ fontSize: 12 }}>{a.duracaoMin} min</span> : null}
                          </Link>
                        </li>
                      ))}
                    </ol>
                  </details>
                );
              })}
            </div>
          )}
        </section>
        <div className="stack" style={{ alignSelf: "start" }}>
        <Link className="panel stack ferramentas-atalho" href={`/m/${m.slug}/ferramentas`} style={{ textDecoration: "none", color: "inherit" }}>
          <span className="eyebrow">Ferramentas</span>
          <h3>Todas as ferramentas</h3>
          <p className="muted">Baixe qualquer ferramenta da mentoria num só lugar.</p>
        </Link>
        {m.temTestes && (
          <section className="panel stack">
            <span className="eyebrow">Comece aqui</span>
            <h3>Sua jornada de entrada</h3>
            <p className="muted">Os 5 testes de entrada serão liberados aqui. Eles formam a base da sua devolutiva individual.</p>
          </section>
        )}
        </div>
      </div>
    </>
  );
}
