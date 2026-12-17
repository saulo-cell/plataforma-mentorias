import Link from "next/link";
import { asc } from "drizzle-orm";
import { db, schema } from "@/db";
import { exigirGestao } from "@/lib/sessao";
import { salvarMentoria } from "@/app/actions/gestao";
import { FormAcao } from "@/components/FormAcao";

export const metadata = { title: "Mentorias" };

type M = typeof schema.mentorias.$inferSelect;
function Campos({ m, todas }: { m?: M; todas: M[] }) {
  return (
    <>
      {m && <input type="hidden" name="id" value={m.id} />}
      <div className="row">
        <label>Nome<input type="text" name="nome" defaultValue={m?.nome} required /></label>
        <label>Endereço (aparece no link)<input type="text" name="slug" defaultValue={m?.slug} placeholder="ex.: eu-sou-o-dominio" /></label>
      </div>
      <label>Descrição curta<textarea name="descricao" rows={2} defaultValue={m?.descricao ?? ""} /></label>
      <label className="check"><input type="checkbox" name="temTestes" defaultChecked={m?.temTestes} /> Tem a jornada “Comece aqui” com os testes de entrada</label>
      <label>É bônus de (quem tem acesso a ela recebe este curso junto)
        <select name="bonusDe" defaultValue={m?.bonusDe ?? ""}>
          <option value="">Não é bônus (acesso liberado aluna por aluna)</option>
          {todas.filter((x) => x.id !== m?.id && !x.bonusDe).map((x) => <option key={x.id} value={x.id}>{x.nome}</option>)}
        </select>
      </label>
      {m && <label className="check"><input type="checkbox" name="ativa" defaultChecked={m.ativa} /> Mentoria ativa (visível para as alunas com acesso)</label>}
    </>
  );
}

export default async function Mentorias() {
  await exigirGestao("cursos");
  const mentorias = await db.select().from(schema.mentorias).orderBy(asc(schema.mentorias.ordem), asc(schema.mentorias.nome));
  return (
    <>
      <div className="head"><div><span className="eyebrow">Gestão</span><h1>Mentorias</h1><p className="muted">Cada aluna só vê as mentorias liberadas para ela.</p></div></div>
      {mentorias.map((m) => (
        <section key={m.id} className="panel" style={{ maxWidth: 760 }}>
          <div className="inline" style={{ justifyContent: "space-between" }}>
            <h3>{m.nome} {!m.ativa && <span className="pill bad">Inativa</span>}</h3>
            <Link className="btn small" href={`/gestao/mentorias/${m.id}`}>Módulos e aulas</Link>
          </div>
          <FormAcao acao={salvarMentoria} botao="Salvar" classeBotao="btn ghost small"><Campos m={m} todas={mentorias} /></FormAcao>
        </section>
      ))}
      <details className="panel" style={{ maxWidth: 760 }}>
        <summary style={{ cursor: "pointer" }}><h3 style={{ display: "inline" }}>Nova mentoria</h3></summary>
        <div style={{ marginTop: 16 }}><FormAcao acao={salvarMentoria} botao="Criar mentoria"><Campos todas={mentorias} /></FormAcao></div>
      </details>
    </>
  );
}
