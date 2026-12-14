import Link from "next/link";
import { notFound } from "next/navigation";
import { exigirLogin } from "@/lib/sessao";
import { mentoriasDe } from "@/lib/mentorias";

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
  return (
    <>
      <div className="head">
        <div>
          <span className="eyebrow">Mentoria</span>
          <h1>{m.nome}</h1>
          {m.descricao && <p className="muted">{m.descricao}</p>}
        </div>
      </div>
      <div className="grid g-main">
        <section className="panel stack">
          <h3>Aulas e materiais</h3>
          <p className="muted">Os módulos e aulas desta mentoria aparecem aqui em breve.</p>
        </section>
        {m.temTestes && (
          <section className="panel stack">
            <span className="eyebrow">Comece aqui</span>
            <h3>Sua jornada de entrada</h3>
            <p className="muted">Os 5 testes de entrada serão liberados aqui. Eles formam a base da sua devolutiva individual.</p>
          </section>
        )}
      </div>
    </>
  );
}
