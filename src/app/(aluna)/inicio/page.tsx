import Link from "next/link";
import { exigirLogin } from "@/lib/sessao";
import { mentoriasDe } from "@/lib/mentorias";
import { Icone } from "@/components/Icone";
import { progressoPorMentoria } from "@/lib/conteudo";

export const metadata = { title: "Início" };

function saudacao() {
  const h = Number(new Date().toLocaleString("en-US", { hour: "numeric", hour12: false, timeZone: "America/Sao_Paulo" }));
  return h < 12 ? "Bom dia" : h < 18 ? "Boa tarde" : "Boa noite";
}

const rotuloSituacao = { liberada: null, bloqueada: "Acesso pausado", expirada: "Acesso encerrado" } as const;

export default async function Inicio() {
  const u = await exigirLogin();
  const mentorias = await mentoriasDe(u);
  const progresso = await progressoPorMentoria(u.id, mentorias.filter((m) => m.situacao === "liberada").map((m) => m.id));
  return (
    <>
      <div className="head">
        <div>
          <span className="eyebrow">{saudacao()}</span>
          <h1>{u.nome.split(" ")[0]}, que bom ter você aqui.</h1>
        </div>
      </div>
      <section className="stack">
        <h2>Suas mentorias</h2>
        {mentorias.length === 0 ? (
          <p className="vazio">Seu acesso ainda está sendo preparado. Assim que for liberado, sua mentoria aparece aqui.</p>
        ) : (
          <div className="cursos">
            {mentorias.map((m) => {
              const travada = m.situacao !== "liberada";
              return (
                <article key={m.id} className={`curso${travada ? " locked" : ""}`}>
                  <div className="capa">
                    <span className="lin" />
                    <img src="/marca/emblema-dourado.png" alt="" />
                    <h3>{m.nome}</h3>
                  </div>
                  <div className="body">
                    {m.descricao && <p className="muted" style={{ fontSize: 14 }}>{m.descricao}</p>}
                    {travada ? (
                      <p className="pill bad" style={{ alignSelf: "flex-start" }}><Icone nome="cadeado" /> {rotuloSituacao[m.situacao]}</p>
                    ) : (
                      <>
                        {(progresso.get(m.id)?.total ?? 0) > 0 && (() => {
                          const p = progresso.get(m.id)!;
                          const pct = Math.round((p.feitas / p.total) * 100);
                          return (
                            <div className="stack" style={{ gap: 6 }}>
                              <div className="meta"><span>{p.feitas} de {p.total} aulas</span><span className="num">{pct}%</span></div>
                              <div className="bar"><i style={{ width: `${pct}%` }} /></div>
                            </div>
                          );
                        })()}
                        <div className="act"><Link className="btn" href={`/m/${m.slug}`}>Entrar <Icone nome="seta" /></Link></div>
                      </>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </>
  );
}
