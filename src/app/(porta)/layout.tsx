export default function PortaLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="porta">
      <div className="lado">
        <img src="/marca/logo-h-dourado.png" alt="Saulo Boccanera" />
        <blockquote>Produtividade começa na <span>clareza</span>. Crescimento sustentável depende dela.</blockquote>
        <small>Performance Consciente</small>
      </div>
      <main className="form"><div>{children}</div></main>
    </div>
  );
}
