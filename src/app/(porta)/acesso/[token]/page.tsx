import Link from "next/link";
import { and, eq, gt, isNull } from "drizzle-orm";
import { db, schema } from "@/db";
import { definirSenha } from "@/app/actions/auth";
import { FormPorta } from "@/components/FormPorta";
import { hashToken } from "@/lib/cripto";

export const metadata = { title: "Criar senha" };

export default async function Acesso({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const [linha] = await db
    .select({ tipo: schema.tokens.tipo, nome: schema.usuarios.nome, email: schema.usuarios.email })
    .from(schema.tokens)
    .innerJoin(schema.usuarios, eq(schema.usuarios.id, schema.tokens.usuarioId))
    .where(and(eq(schema.tokens.tokenHash, hashToken(token)), isNull(schema.tokens.usadoEm), gt(schema.tokens.expiraEm, new Date())));

  if (!linha) {
    return (
      <>
        <h1>Este link não vale mais</h1>
        <p className="muted">Ele pode ter expirado ou já ter sido usado. Peça um novo link abaixo ou fale com o Saulo.</p>
        <Link className="btn" href="/esqueci-senha" style={{ justifyContent: "center" }}>Pedir novo link</Link>
      </>
    );
  }
  const primeiro = linha.nome.split(" ")[0];
  return (
    <>
      <div className="stack" style={{ gap: 8 }}>
        <span className="eyebrow">{linha.tipo === "convite" ? "Primeiro acesso" : "Nova senha"}</span>
        <h1>{linha.tipo === "convite" ? `${primeiro}, crie sua senha` : "Crie sua nova senha"}</h1>
        <p className="muted">Você vai entrar com o e-mail <b>{linha.email}</b>.</p>
      </div>
      <FormPorta acao={definirSenha} botao="Salvar e entrar">
        <input type="hidden" name="token" value={token} />
        <label>Senha (mínimo 8 caracteres)<input type="password" name="senha" minLength={8} autoComplete="new-password" required /></label>
        <label>Repita a senha<input type="password" name="confirma" minLength={8} autoComplete="new-password" required /></label>
      </FormPorta>
    </>
  );
}
