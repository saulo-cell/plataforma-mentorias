import Link from "next/link";
import { sair } from "@/app/actions/auth";
import type { UsuarioLogado } from "@/lib/sessao";
import { Icone } from "./Icone";
import { Menu, type ItemMenu } from "./Menu";

function iniciais(nome: string) {
  const p = nome.trim().split(/\s+/);
  return ((p[0]?.[0] ?? "") + (p.length > 1 ? p[p.length - 1][0] : "")).toUpperCase();
}

const papelRotulo = { dono: "Mentor", admin: "Administrador(a)", aluna: "Mentorada" } as const;

export function Shell({ usuario, itens, rotulo, children }: {
  usuario: UsuarioLogado; itens: ItemMenu[]; rotulo: string; children: React.ReactNode;
}) {
  return (
    <div className="app">
      <input type="checkbox" id="menu-toggle" className="menu-toggle" aria-label="Abrir menu" />
      <aside className="side">
        <Link href="/" className="brand">
          <img src="/marca/logo-h-dourado.png" alt="Saulo Boccanera" />
          <small>{rotulo}</small>
        </Link>
        {usuario.papel !== "aluna" && (
          <div className="portas" role="group" aria-label="Área">
            <Link href="/gestao" style={{ textAlign: "center", padding: "7px 0", borderRadius: 999, fontSize: 13, textDecoration: "none",
              background: rotulo === "Gestão" ? "var(--gold)" : "none", color: rotulo === "Gestão" ? "#000" : "var(--side-muted)" }}>Gestão</Link>
            <Link href="/inicio" style={{ textAlign: "center", padding: "7px 0", borderRadius: 999, fontSize: 13, textDecoration: "none",
              background: rotulo !== "Gestão" ? "var(--gold)" : "none", color: rotulo !== "Gestão" ? "#000" : "var(--side-muted)" }}>Ver como aluna</Link>
          </div>
        )}
        <Menu itens={itens} />
        <div className="user">
          <div className="avatar">{iniciais(usuario.nome)}</div>
          <div style={{ minWidth: 0 }}>
            <b>{usuario.nome}</b>
            <span>{papelRotulo[usuario.papel]}</span>
            <form action={sair}><button className="sair" type="submit">Sair</button></form>
          </div>
        </div>
      </aside>
      <label htmlFor="menu-toggle" className="scrim" aria-hidden="true" />
      <div className="main">
        <div className="topbar">
          <label htmlFor="menu-toggle" className="icon-btn menu-btn" aria-label="Menu"><Icone nome="menu" /></label>
          <span className="proto-tag"><i /> {rotulo}</span>
          <span />
        </div>
        <main className="view">{children}</main>
      </div>
    </div>
  );
}
