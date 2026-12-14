/** Permissões que o dono pode dar a cada administrador. */
export const PERMISSOES = {
  alunas: "Cadastrar e editar alunas",
  acessos: "Liberar e bloquear acessos",
  financeiro: "Ver e lançar financeiro",
  notas: "Notas internas e devolutivas",
  cursos: "Mentorias, aulas e materiais",
  admins: "Gerenciar administradores",
} as const;

export type Permissao = keyof typeof PERMISSOES;

export function temPermissao(
  usuario: { papel: string; permissoes: string[] },
  permissao: Permissao,
): boolean {
  if (usuario.papel === "dono") return true;
  if (usuario.papel !== "admin") return false;
  return usuario.permissoes.includes(permissao);
}
