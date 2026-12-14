/**
 * Prepara a plataforma pela primeira vez:
 *  - cria a mentoria Pentagrama (se ainda não existir);
 *  - cria o cadastro do dono (DONO_NOME / DONO_EMAIL do .env) e mostra o link para criar a senha.
 * Pode ser rodado de novo sem problema: só gera um novo link.
 */
import { createHash, randomBytes } from "node:crypto";
import { drizzle } from "drizzle-orm/postgres-js";
import { and, eq, isNull } from "drizzle-orm";
import postgres from "postgres";
import * as schema from "../src/db/schema";

async function main() {
  const nome = process.env.DONO_NOME?.trim() || "Saulo Boccanera";
  const email = process.env.DONO_EMAIL?.trim().toLowerCase();
  if (!email) throw new Error("Defina DONO_EMAIL no arquivo .env");
  const sql = postgres(process.env.DATABASE_URL!, { max: 1 });
  const db = drizzle(sql, { schema });

  await db.insert(schema.mentorias).values({
    slug: "pentagrama",
    nome: "Pentagrama da Performance Consciente",
    descricao: "Fundamento e Maestria da Performance Consciente.",
    temTestes: true,
    ordem: 1,
  }).onConflictDoNothing();

  let [dono] = await db.select().from(schema.usuarios).where(eq(schema.usuarios.email, email));
  if (!dono) {
    [dono] = await db.insert(schema.usuarios).values({ nome, email, papel: "dono" }).returning();
  } else if (dono.papel !== "dono") {
    [dono] = await db.update(schema.usuarios).set({ papel: "dono", ativo: true }).where(eq(schema.usuarios.id, dono.id)).returning();
  }

  await db.update(schema.tokens).set({ usadoEm: new Date() })
    .where(and(eq(schema.tokens.usuarioId, dono.id), isNull(schema.tokens.usadoEm)));
  const token = randomBytes(32).toString("base64url");
  await db.insert(schema.tokens).values({
    usuarioId: dono.id, tipo: "convite",
    tokenHash: createHash("sha256").update(token).digest("hex"),
    expiraEm: new Date(Date.now() + 2 * 86400_000),
  });
  const base = (process.env.APP_URL ?? "http://localhost:3000").replace(/\/$/, "");
  console.log(`\nPronto. Abra este link para criar a sua senha (vale 48 horas):\n${base}/acesso/${token}\n`);
  await sql.end();
}

main().catch((e) => { console.error(e); process.exit(1); });
