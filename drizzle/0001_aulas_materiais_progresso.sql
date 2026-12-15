CREATE TABLE "aulas" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"modulo_id" uuid NOT NULL,
	"titulo" text NOT NULL,
	"descricao" text,
	"video_url" text,
	"duracao_min" integer,
	"ordem" integer DEFAULT 0 NOT NULL,
	"publicada" boolean DEFAULT false NOT NULL,
	"criado_em" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "materiais" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"aula_id" uuid NOT NULL,
	"titulo" text NOT NULL,
	"arquivo" text NOT NULL,
	"nome_original" text NOT NULL,
	"tipo" text NOT NULL,
	"tamanho" integer NOT NULL,
	"criado_em" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "modulos" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"mentoria_id" uuid NOT NULL,
	"titulo" text NOT NULL,
	"descricao" text,
	"ordem" integer DEFAULT 0 NOT NULL,
	"publicado" boolean DEFAULT false NOT NULL,
	"criado_em" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "progresso" (
	"usuario_id" uuid NOT NULL,
	"aula_id" uuid NOT NULL,
	"concluida_em" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "progresso_usuario_id_aula_id_pk" PRIMARY KEY("usuario_id","aula_id")
);
--> statement-breakpoint
ALTER TABLE "aulas" ADD CONSTRAINT "aulas_modulo_id_modulos_id_fk" FOREIGN KEY ("modulo_id") REFERENCES "public"."modulos"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "materiais" ADD CONSTRAINT "materiais_aula_id_aulas_id_fk" FOREIGN KEY ("aula_id") REFERENCES "public"."aulas"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "modulos" ADD CONSTRAINT "modulos_mentoria_id_mentorias_id_fk" FOREIGN KEY ("mentoria_id") REFERENCES "public"."mentorias"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "progresso" ADD CONSTRAINT "progresso_usuario_id_usuarios_id_fk" FOREIGN KEY ("usuario_id") REFERENCES "public"."usuarios"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "progresso" ADD CONSTRAINT "progresso_aula_id_aulas_id_fk" FOREIGN KEY ("aula_id") REFERENCES "public"."aulas"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "aulas_modulo_idx" ON "aulas" USING btree ("modulo_id");--> statement-breakpoint
CREATE INDEX "materiais_aula_idx" ON "materiais" USING btree ("aula_id");--> statement-breakpoint
CREATE INDEX "modulos_mentoria_idx" ON "modulos" USING btree ("mentoria_id");