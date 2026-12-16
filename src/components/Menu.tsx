"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icone, type NomeIcone } from "./Icone";

export type ItemMenu = { href: string; rotulo: string; icone: NomeIcone; exato?: boolean; exceto?: string; sub?: boolean };

export function Menu({ itens }: { itens: ItemMenu[] }) {
  const atual = usePathname();
  return (
    <nav className="menu" aria-label="Menu principal">
      {itens.map((i) => {
        const ativo = (i.exato ? atual === i.href : atual === i.href || atual.startsWith(i.href + "/")) && !(i.exceto && atual.startsWith(i.exceto));
        return (
          <Link key={i.href} href={i.href} aria-current={ativo ? "page" : undefined} className={i.sub ? "sub" : undefined}
            onClick={() => { const t = document.getElementById("menu-toggle") as HTMLInputElement | null; if (t) t.checked = false; }}>
            <Icone nome={i.icone} />
            {i.rotulo}
          </Link>
        );
      })}
    </nav>
  );
}
