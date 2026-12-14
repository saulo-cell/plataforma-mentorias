import Link from "next/link";
import { asc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { exigirGestao } from "@/lib/sessao";
import { cadastrarAluna } from "@/app/actions/gestao";
import { FormAcao } from "@/components/FormAcao";

export const metadata = { title: "Cadastrar aluna" };

export default async function NovaAluna() {
  await exigirGestao("alunas");
  const mentorias = await db.select().from(schema.mentorias).where(eq(schema.mentorias.ativa, true)).orderBy(asc(schema.mentorias.ordem));
  return (
    <>
      <div className="head"><div><Link href="/gestao/alunas" className="eyebrow" style={{ textDecoration: "none" }}>← Alunas</Link><h1>Cadastrar aluna</h1></div></div>
      <section className="panel" style={{ maxWidth: 760 }}>
        <FormAcao acao={cadastrarAluna} botao="Cadastrar">
          <div className="row">
            <label>Nome completo<input type="text" name="nome" required /></label>
            <label>E-mail<input type="email" name="email" required /></label>
          </div>
          <div className="row">
            <label>WhatsApp<input type="tel" name="telefone" /></label>
            <label>Empresa<input type="text" name="empresa" /></label>
          </div>
          <fieldset className="stack" style={{ border: 0, padding: 0, margin: 0, gap: 8 }}>
            <legend className="eyebrow" style={{ marginBottom: 8 }}>Liberar acesso a</legend>
            {mentorias.map((m, i) => (
              <label key={m.id} className="check"><input type="checkbox" name="mentorias" value={m.id} defaultChecked={i === 0} /> {m.nome}</label>
            ))}
          </fieldset>
          <div className="row">
            <label>Acesso até (deixe vazio para sem prazo)<input type="date" name="acessoAte" /></label>
          </div>
          <label className="check"><input type="checkbox" name="enviarEmail" defaultChecked /> Enviar agora o e-mail de boas-vindas com o link de primeiro acesso</label>
        </FormAcao>
      </section>
    </>
  );
}
