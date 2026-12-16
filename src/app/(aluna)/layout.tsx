import { Shell } from "@/components/Shell";
import type { ItemMenu } from "@/components/Menu";
import { exigirLogin } from "@/lib/sessao";
import { mentoriasDe } from "@/lib/mentorias";

export default async function AlunaLayout({ children }: { children: React.ReactNode }) {
  const u = await exigirLogin();
  const mentorias = await mentoriasDe(u);
  const itens: ItemMenu[] = [
    { href: "/inicio", rotulo: "Início", icone: "casa", exato: true },
    ...mentorias.filter((m) => m.situacao === "liberada").flatMap((m, _i, lib) => [
      { href: `/m/${m.slug}`, rotulo: m.nome, icone: "livro" as const, exceto: `/m/${m.slug}/ferramentas` },
      { href: `/m/${m.slug}/ferramentas`, rotulo: lib.length > 1 ? `Ferramentas · ${m.nome}` : "Ferramentas", icone: "lista" as const },
    ]),
  ];
  return <Shell usuario={u} itens={itens} rotulo={u.papel === "aluna" ? "Área da mentorada" : "Visão da aluna"}>{children}</Shell>;
}
