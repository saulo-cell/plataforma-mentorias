import Link from "next/link";
import { notFound } from "next/navigation";
import { asc, inArray } from "drizzle-orm";
import { db, schema } from "@/db";
import { exigirLogin } from "@/lib/sessao";
import { mentoriasDe } from "@/lib/mentorias";
import { conteudoDaMentoria } from "@/lib/conteudo";
import { Icone } from "@/components/Icone";

/** "Roda da Vida (PDF para ler e imprimir)" → nome "Roda da Vida", formato "PDF". */
function separar(titulo: string, nomeOriginal: string) {
  const nome = titulo.replace(/\s*\([^)]*\)\s*$/, "").trim() || titulo;
  const ext = (nomeOriginal.split(".").pop() ?? "").toLowerCase();
  const formato = ext === "pdf" ? "PDF" : ext.startsWith("doc") ? "Word" : ext.startsWith("xls") || ext === "csv" ? "Excel" : ext.startsWith("ppt") ? "PowerPoint" : ext.toUpperCase();
  return { nome, formato };
}
const ORDEM_FORMATO = ["PDF", "Word", "Excel", "PowerPoint"];

type Ferramenta = { nome: string; arquivos: Map<string, string>; aulas: { id: string; titulo: string; modulo: number }[] };

export default async function Ferramentas({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const u = await exigirLogin();
  const m = (await mentoriasDe(u)).find((x) => x.slug === slug);
  if (!m || m.situacao !== "liberada") notFound();

  const modulos = await conteudoDaMentoria(m.id, true);
  const aulaIds = modulos.flatMap((x) => x.aulas.map((a) => a.id));
  const materiais = aulaIds.length
    ? await db.select().from(schema.materiais).where(inArray(schema.materiais.aulaId, aulaIds)).orderBy(asc(schema.materiais.criadoEm))
    : [];

  // Cada ferramenta aparece uma vez só, no primeiro módulo em que é usada,
  // mesmo que esteja em várias aulas.
  const vistas = new Map<string, Ferramenta>();
  const grupos = modulos.map((mod, mi) => {
    const lista: Ferramenta[] = [];
    for (const aula of mod.aulas) {
      for (const mt of materiais.filter((x) => x.aulaId === aula.id)) {
        const { nome, formato } = separar(mt.titulo, mt.nomeOriginal);
        const chave = nome.toLocaleLowerCase("pt-BR");
        let f = vistas.get(chave);
        if (!f) { f = { nome, arquivos: new Map(), aulas: [] }; vistas.set(chave, f); lista.push(f); }
        if (!f.arquivos.has(formato)) f.arquivos.set(formato, mt.id);
        if (!f.aulas.some((a) => a.id === aula.id)) f.aulas.push({ id: aula.id, titulo: aula.titulo, modulo: mi + 1 });
      }
    }
    return { id: mod.id, titulo: mod.titulo, lista };
  }).filter((g) => g.lista.length > 0);

  return (
    <>
      <div className="head">
        <div>
          <span className="eyebrow">{m.nome}</span>
          <h1>Ferramentas</h1>
          <p className="muted">Todas as ferramentas da mentoria num só lugar. Baixe em PDF para ler e imprimir, ou em Word e Excel para preencher.</p>
        </div>
        <Link className="btn ghost" href={`/m/${m.slug}`}>Voltar às aulas</Link>
      </div>
      {grupos.length === 0 ? (
        <p className="vazio">As ferramentas desta mentoria aparecem aqui em breve.</p>
      ) : (
        <div className="stack">
          {grupos.map((g) => (
            <section key={g.id} className="panel stack">
              <h3>{g.titulo}</h3>
              <div className="ferramentas">
                {g.lista.map((f) => (
                  <div key={f.nome} className="ferramenta">
                    <span className="ico-box"><Icone nome="livro" /></span>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <strong style={{ display: "block" }}>{f.nome}</strong>
                      <span className="muted" style={{ fontSize: 12 }}>
                        {[...new Set(f.aulas.map((a) => a.modulo))].map((mod, k, mods) => {
                          const doMod = f.aulas.filter((a) => a.modulo === mod);
                          return (
                            <span key={mod}>
                              {k > 0 && " · "}
                              {mods.length > 1 && `Módulo ${mod}: `}
                              {mods.length > 1 ? (doMod.length === 1 ? "aula " : "aulas ") : (doMod.length === 1 ? "Aula " : "Aulas ")}
                              {doMod.map((a, i) => (
                                <span key={a.id}>{i > 0 && ", "}<Link href={`/m/${m.slug}/aula/${a.id}`}>{a.titulo.split(" · ")[0]}</Link></span>
                              ))}
                            </span>
                          );
                        })}
                      </span>
                    </div>
                    <div className="inline" style={{ gap: 6 }}>
                      {[...f.arquivos.entries()].sort((a, b) => ORDEM_FORMATO.indexOf(a[0]) - ORDEM_FORMATO.indexOf(b[0])).map(([formato, id]) => (
                        <a key={id} className="btn ghost small" href={`/arquivos/${id}`}>{formato}</a>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </>
  );
}
