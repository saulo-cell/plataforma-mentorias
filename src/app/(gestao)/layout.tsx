import { Shell } from "@/components/Shell";
import type { ItemMenu } from "@/components/Menu";
import { exigirGestao } from "@/lib/sessao";
import { temPermissao } from "@/lib/permissoes";

export default async function GestaoLayout({ children }: { children: React.ReactNode }) {
  const u = await exigirGestao();
  const itens: ItemMenu[] = [
    { href: "/gestao", rotulo: "Painel", icone: "painel", exato: true },
    { href: "/gestao/alunas", rotulo: "Alunas", icone: "pessoas" },
    ...(temPermissao(u, "cursos") ? [{ href: "/gestao/mentorias", rotulo: "Mentorias", icone: "livro" as const }] : []),
    { href: "/gestao/registro", rotulo: "Registro de ações", icone: "lista" },
  ];
  return <Shell usuario={u} itens={itens} rotulo="Gestão">{children}</Shell>;
}
