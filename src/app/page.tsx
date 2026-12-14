import { redirect } from "next/navigation";
import { usuarioAtual } from "@/lib/sessao";

export default async function Raiz() {
  const u = await usuarioAtual();
  if (!u) redirect("/entrar");
  redirect(u.papel === "aluna" ? "/inicio" : "/gestao");
}
