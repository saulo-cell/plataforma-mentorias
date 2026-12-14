import Link from "next/link";

export default function NaoEncontrado() {
  return (
    <main className="view" style={{ margin: "10vh auto", maxWidth: 520, textAlign: "center", alignItems: "center" }}>
      <img src="/marca/emblema-dourado.png" alt="" width={56} />
      <h1>Página não encontrada</h1>
      <p className="muted">O endereço pode estar errado, ou este conteúdo não faz parte do seu acesso.</p>
      <Link className="btn" href="/">Voltar ao início</Link>
    </main>
  );
}
