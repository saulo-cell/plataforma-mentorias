/** Exclusão em dois passos (sem janela de confirmação do navegador). */
export function Excluir({ acao, id, rotulo = "Excluir", aviso }: {
  acao: (f: FormData) => Promise<void>; id: string; rotulo?: string; aviso: string;
}) {
  return (
    <details className="excluir">
      <summary className="btn danger small">{rotulo}</summary>
      <form action={acao} className="stack" style={{ gap: 8, marginTop: 8 }}>
        <input type="hidden" name="id" value={id} />
        <span className="muted" style={{ fontSize: 13 }}>{aviso}</span>
        <button className="btn danger small" style={{ alignSelf: "flex-start" }}>Confirmar exclusão</button>
      </form>
    </details>
  );
}

export function Mover({ acao, id, primeiro, ultimo }: { acao: (f: FormData) => Promise<void>; id: string; primeiro: boolean; ultimo: boolean }) {
  return (
    <form action={acao} className="inline" style={{ gap: 4 }}>
      <input type="hidden" name="id" value={id} />
      <button className="icon-btn" name="direcao" value="cima" disabled={primeiro} aria-label="Mover para cima" title="Mover para cima">↑</button>
      <button className="icon-btn" name="direcao" value="baixo" disabled={ultimo} aria-label="Mover para baixo" title="Mover para baixo">↓</button>
    </form>
  );
}
