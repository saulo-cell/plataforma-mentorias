import Link from "next/link";
import { pedirNovaSenha } from "@/app/actions/auth";
import { FormPorta } from "@/components/FormPorta";

export const metadata = { title: "Nova senha" };

export default function EsqueciSenha() {
  return (
    <>
      <div className="stack" style={{ gap: 8 }}>
        <span className="eyebrow">Nova senha</span>
        <h1>Vamos criar uma nova senha</h1>
        <p className="muted">Informe o e-mail do seu cadastro. Enviaremos um link válido por 24 horas.</p>
      </div>
      <FormPorta acao={pedirNovaSenha} botao="Enviar link">
        <label>E-mail<input type="email" name="email" autoComplete="email" required /></label>
      </FormPorta>
      <Link href="/entrar" style={{ fontSize: 14 }}>Voltar para entrar</Link>
    </>
  );
}
