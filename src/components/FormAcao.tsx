"use client";
import { startTransition, useActionState, useState } from "react";
import type { EstadoGestao } from "@/app/actions/gestao";

export function FormAcao({ acao, botao, children, classeBotao = "btn", className = "stack" }: {
  acao: (e: EstadoGestao, f: FormData) => Promise<EstadoGestao>; botao: string; children?: React.ReactNode;
  classeBotao?: string; className?: string;
}) {
  const [estado, enviar, pendente] = useActionState(acao, undefined);
  const [copiado, setCopiado] = useState(false);
  return (
    <form
      // Envio manual: assim os campos não são apagados quando aparece um erro.
      onSubmit={(e) => { e.preventDefault(); const dados = new FormData(e.currentTarget); startTransition(() => enviar(dados)); }} className={className}>
      {children}
      <div className="inline">
        <button className={classeBotao} type="submit" disabled={pendente}>{pendente ? "Aguarde…" : botao}</button>
      </div>
      {estado?.erro && <p className="aviso bad" role="alert">{estado.erro}</p>}
      {estado?.ok && <p className="aviso ok" role="status">{estado.ok}</p>}
      {estado?.link && (
        <div className="stack" style={{ gap: 8 }}>
          <div className="link-copia">{estado.link}</div>
          <button type="button" className="btn ghost small" style={{ alignSelf: "flex-start" }}
            onClick={() => { navigator.clipboard.writeText(estado.link!); setCopiado(true); }}>
            {copiado ? "Link copiado" : "Copiar link"}
          </button>
        </div>
      )}
    </form>
  );
}
