"use client";
import { startTransition, useActionState } from "react";
import type { Estado } from "@/app/actions/auth";

export function FormPorta({ acao, botao, children }: {
  acao: (e: Estado, f: FormData) => Promise<Estado>; botao: string; children: React.ReactNode;
}) {
  const [estado, enviar, pendente] = useActionState(acao, undefined);
  return (
    <form
      // Envio manual: assim os campos não são apagados quando aparece um erro.
      onSubmit={(e) => { e.preventDefault(); const dados = new FormData(e.currentTarget); startTransition(() => enviar(dados)); }} className="stack">
      {children}
      {estado?.erro && <p className="aviso bad" role="alert">{estado.erro}</p>}
      {estado?.ok && <p className="aviso ok" role="status">{estado.ok}</p>}
      <button className="btn" type="submit" disabled={pendente} style={{ justifyContent: "center" }}>
        {pendente ? "Aguarde…" : botao}
      </button>
    </form>
  );
}
