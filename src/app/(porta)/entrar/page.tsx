import Link from "next/link";
import { redirect } from "next/navigation";
import { entrar } from "@/app/actions/auth";
import { FormPorta } from "@/components/FormPorta";
import { usuarioAtual } from "@/lib/sessao";

export const metadata = { title: "Entrar" };

export default async function Entrar() {
  if (await usuarioAtual()) redirect("/");
  return (
    <>
      <div className="stack" style={{ gap: 8 }}>
        <span className="eyebrow">Área de mentoria</span>
        <h1>Bem-vinda de volta</h1>
      </div>
      <FormPorta acao={entrar} botao="Entrar">
        <label>E-mail<input type="email" name="email" autoComplete="email" required /></label>
        <label>Senha<input type="password" name="senha" autoComplete="current-password" required /></label>
      </FormPorta>
      <Link href="/esqueci-senha" style={{ fontSize: 14 }}>Esqueci minha senha</Link>
    </>
  );
}
