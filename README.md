# Plataforma de Mentorias — Saulo Boccanera

Plataforma própria das mentorias de Saulo Boccanera (começando pelo **Pentagrama da Performance Consciente**).
Endereço: **mentoria.sauloboccanera.com.br**.

Uma única plataforma abriga várias mentorias. Cada aluna só vê as mentorias liberadas para ela.

## O que já funciona (etapa 1 — base)

- Entrada com e-mail e senha, primeiro acesso por link (convite) e "esqueci minha senha".
- Área da aluna: vê só as mentorias dela; acesso pausado ou com prazo vencido aparece travado.
- Gestão (Saulo e administradores):
  - cadastrar aluna e liberar uma ou mais mentorias, com prazo opcional;
  - e-mail de boas-vindas com a marca, ou link para copiar e mandar por WhatsApp;
  - pausar/reativar acesso por mentoria, mudar prazo, pausar o cadastro inteiro;
  - criar e editar mentorias (com ou sem a jornada "Comece aqui");
  - registro de ações: quem fez o quê, e quando.
- Permissões de administradores já previstas (alunas, acessos, financeiro, notas, cursos, admins).

## Etapa 2 — aulas e progresso

- Gestão monta módulos e aulas por mentoria (reordenar, rascunho/publicado).
- Aula com vídeo do Panda Video (cola-se o link ou o código de incorporação), texto e materiais para baixar.
- Materiais só são baixados por quem tem acesso liberado (ficam na pasta `ARQUIVOS_DIR`).
- Aluna marca aulas como concluídas; progresso aparece para ela e na ficha da Gestão.

## Próximas etapas

3. "Comece aqui": os 5 testes e a devolutiva por IA revisada pelo Saulo.
4. Financeiro e tela de administradores.
5. Publicação na VPS e migração das alunas.

## Tecnologia

Next.js 16 · PostgreSQL · Drizzle ORM · Resend (e-mails) · Docker + Caddy (HTTPS) na VPS Hostinger.

## Rodar no computador (desenvolvimento)

```bash
cp .env.example .env         # preencha DONO_EMAIL
npm install
npm run db:migrar            # cria as tabelas
npm run criar-dono           # cria a mentoria Pentagrama e mostra o link para a sua senha
npm run dev                  # abre em http://localhost:3000
```

Sem `RESEND_API_KEY`, os e-mails aparecem no terminal e a Gestão mostra o link para copiar.

## Publicar na VPS (Docker)

```bash
cp .env.example .env         # preencha DOMINIO, APP_URL, BANCO_SENHA, RESEND_API_KEY, DONO_EMAIL
docker compose up -d --build
docker compose exec app npm run criar-dono   # mostra o link para o Saulo criar a senha
```

Antes, aponte o DNS de `mentoria.sauloboccanera.com.br` (registro A) para o IP da VPS.
O banco é atualizado sozinho a cada nova versão (pasta `drizzle/`).

## Conteúdo das mentorias

Os módulos e aulas ficam descritos em `conteudo/<mentoria>.json` (título, vídeo do Panda, duração).
Para carregar na plataforma (no computador ou na VPS):

```bash
npm run importar-conteudo -- conteudo/pentagrama.json
# na VPS: docker compose exec app npm run importar-conteudo -- conteudo/pentagrama.json
```

Pode rodar de novo sem duplicar: aulas são reconhecidas pelo vídeo.

## Mudanças no banco

Altere `src/db/schema.ts` e rode `npm run db:gerar` para criar a migração.
