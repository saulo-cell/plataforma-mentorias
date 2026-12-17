import {
  pgTable, pgEnum, uuid, text, boolean, timestamp, date, integer, uniqueIndex, index, primaryKey, type AnyPgColumn,
} from "drizzle-orm/pg-core";

export const papelEnum = pgEnum("papel", ["dono", "admin", "aluna"]);
export const statusMatriculaEnum = pgEnum("status_matricula", ["ativa", "bloqueada"]);
export const tipoTokenEnum = pgEnum("tipo_token", ["convite", "redefinir"]);

/** Pessoas que entram na plataforma: Saulo (dono), administradores e alunas. */
export const usuarios = pgTable("usuarios", {
  id: uuid("id").primaryKey().defaultRandom(),
  nome: text("nome").notNull(),
  email: text("email").notNull(),
  telefone: text("telefone"),
  empresa: text("empresa"),
  senhaHash: text("senha_hash"),
  papel: papelEnum("papel").notNull().default("aluna"),
  /** Permissões de administradores (o dono tem todas). */
  permissoes: text("permissoes").array().notNull().default([]),
  ativo: boolean("ativo").notNull().default(true),
  ultimoAcesso: timestamp("ultimo_acesso", { withTimezone: true }),
  criadoEm: timestamp("criado_em", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [uniqueIndex("usuarios_email_idx").on(t.email)]);

/** Cada mentoria da plataforma (Pentagrama, Eu Sou o Domínio, futuras). */
export const mentorias = pgTable("mentorias", {
  id: uuid("id").primaryKey().defaultRandom(),
  slug: text("slug").notNull(),
  nome: text("nome").notNull(),
  descricao: text("descricao"),
  /** Se a mentoria tem a jornada "Comece aqui" com os testes de entrada. */
  temTestes: boolean("tem_testes").notNull().default(false),
  ativa: boolean("ativa").notNull().default(true),
  ordem: integer("ordem").notNull().default(0),
  /** Bônus de outra mentoria: quem tem acesso a ela também vê este curso, com o mesmo prazo e situação. */
  bonusDe: uuid("bonus_de").references((): AnyPgColumn => mentorias.id, { onDelete: "set null" }),
  criadoEm: timestamp("criado_em", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [uniqueIndex("mentorias_slug_idx").on(t.slug)]);

/** Acesso de uma aluna a uma mentoria. */
export const matriculas = pgTable("matriculas", {
  id: uuid("id").primaryKey().defaultRandom(),
  usuarioId: uuid("usuario_id").notNull().references(() => usuarios.id, { onDelete: "cascade" }),
  mentoriaId: uuid("mentoria_id").notNull().references(() => mentorias.id, { onDelete: "cascade" }),
  status: statusMatriculaEnum("status").notNull().default("ativa"),
  /** Data final do acesso (vazio = sem prazo). */
  acessoAte: date("acesso_ate"),
  criadoEm: timestamp("criado_em", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [uniqueIndex("matriculas_usuario_mentoria_idx").on(t.usuarioId, t.mentoriaId)]);

export const sessoes = pgTable("sessoes", {
  /** Hash SHA-256 do token guardado no cookie. */
  id: text("id").primaryKey(),
  usuarioId: uuid("usuario_id").notNull().references(() => usuarios.id, { onDelete: "cascade" }),
  expiraEm: timestamp("expira_em", { withTimezone: true }).notNull(),
  criadoEm: timestamp("criado_em", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("sessoes_usuario_idx").on(t.usuarioId)]);

/** Links de primeiro acesso e de redefinição de senha. */
export const tokens = pgTable("tokens", {
  id: uuid("id").primaryKey().defaultRandom(),
  usuarioId: uuid("usuario_id").notNull().references(() => usuarios.id, { onDelete: "cascade" }),
  tipo: tipoTokenEnum("tipo").notNull(),
  tokenHash: text("token_hash").notNull(),
  expiraEm: timestamp("expira_em", { withTimezone: true }).notNull(),
  usadoEm: timestamp("usado_em", { withTimezone: true }),
  criadoEm: timestamp("criado_em", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [uniqueIndex("tokens_hash_idx").on(t.tokenHash)]);

/** Registro de ações na Gestão: quem fez o quê, e quando. */
export const registroAcoes = pgTable("registro_acoes", {
  id: uuid("id").primaryKey().defaultRandom(),
  autorId: uuid("autor_id").references(() => usuarios.id, { onDelete: "set null" }),
  autorNome: text("autor_nome").notNull(),
  acao: text("acao").notNull(),
  alvoUsuarioId: uuid("alvo_usuario_id").references(() => usuarios.id, { onDelete: "set null" }),
  detalhe: text("detalhe"),
  criadoEm: timestamp("criado_em", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("registro_criado_idx").on(t.criadoEm)]);

export type Usuario = typeof usuarios.$inferSelect;
export type Mentoria = typeof mentorias.$inferSelect;
export type Matricula = typeof matriculas.$inferSelect;

/** Módulos de uma mentoria (ex.: "Fundamento", "Maestria", ou temas). */
export const modulos = pgTable("modulos", {
  id: uuid("id").primaryKey().defaultRandom(),
  mentoriaId: uuid("mentoria_id").notNull().references(() => mentorias.id, { onDelete: "cascade" }),
  titulo: text("titulo").notNull(),
  descricao: text("descricao"),
  ordem: integer("ordem").notNull().default(0),
  publicado: boolean("publicado").notNull().default(false),
  criadoEm: timestamp("criado_em", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("modulos_mentoria_idx").on(t.mentoriaId)]);

export const aulas = pgTable("aulas", {
  id: uuid("id").primaryKey().defaultRandom(),
  moduloId: uuid("modulo_id").notNull().references(() => modulos.id, { onDelete: "cascade" }),
  titulo: text("titulo").notNull(),
  descricao: text("descricao"),
  /** Endereço do player do Panda Video (link de incorporação). */
  videoUrl: text("video_url"),
  duracaoMin: integer("duracao_min"),
  ordem: integer("ordem").notNull().default(0),
  publicada: boolean("publicada").notNull().default(false),
  criadoEm: timestamp("criado_em", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("aulas_modulo_idx").on(t.moduloId)]);

/** Arquivos para a aluna baixar (PDF, planilha, áudio...), ligados a uma aula. */
export const materiais = pgTable("materiais", {
  id: uuid("id").primaryKey().defaultRandom(),
  aulaId: uuid("aula_id").notNull().references(() => aulas.id, { onDelete: "cascade" }),
  titulo: text("titulo").notNull(),
  /** Nome do arquivo guardado na pasta de arquivos do servidor. */
  arquivo: text("arquivo").notNull(),
  nomeOriginal: text("nome_original").notNull(),
  tipo: text("tipo").notNull(),
  tamanho: integer("tamanho").notNull(),
  criadoEm: timestamp("criado_em", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("materiais_aula_idx").on(t.aulaId)]);

/** Aulas concluídas por cada aluna. */
export const progresso = pgTable("progresso", {
  usuarioId: uuid("usuario_id").notNull().references(() => usuarios.id, { onDelete: "cascade" }),
  aulaId: uuid("aula_id").notNull().references(() => aulas.id, { onDelete: "cascade" }),
  concluidaEm: timestamp("concluida_em", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [primaryKey({ columns: [t.usuarioId, t.aulaId] })]);

export type Modulo = typeof modulos.$inferSelect;
export type Aula = typeof aulas.$inferSelect;
export type Material = typeof materiais.$inferSelect;
