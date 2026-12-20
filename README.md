# Mão de Vaca API

API REST de finanças pessoais com NestJS, TypeScript, PostgreSQL e arquitetura hexagonal.

## Desenvolvimento com Docker

```sh
cp .env.example .env
docker compose up --build -d
```

A API fica em http://localhost:3000 e o banco permanece na rede interna do Compose. As migrations são aplicadas na inicialização. Configure as credenciais OAuth no `.env`.

Para executar sem Docker, configure `DATABASE_URL` e `PUBLIC_ORIGIN` no ambiente e use Node.js 22.

```sh
npm ci
npm run dev
npm test
npm run build
```

## Stack completa

Publique ou construa uma imagem da SPA e defina `SPA_IMAGE` no ambiente. O arquivo adicional inicia o servidor web junto da API e do banco.

```sh
SPA_IMAGE=mao-de-vaca-spa:local docker compose -f compose.yaml -f compose.web.yaml up --build -d
```

A imagem precisa existir antes desse comando. Para construí-la localmente a partir do repositório vizinho, execute `docker build -t mao-de-vaca-spa:local ../Mao-de-Vaca-spa`.

Em produção, configure segredos fortes, `DATABASE_URL`, `PUBLIC_ORIGIN` HTTPS e `SPA_IMAGE`. Acrescente `-f compose.production.yaml` ao comando Compose para ativar cookies seguros e remover a porta pública da API. Termine TLS no proxy da hospedagem. Configure backups do PostgreSQL.

## OAuth

Cadastre as seguintes URLs de retorno no respectivo provedor, usando a origem pública da SPA.

- Google — `/api/v1/auth/google/callback`, com `GOOGLE_CLIENT_ID` e `GOOGLE_CLIENT_SECRET`.

`PUBLIC_ORIGIN` deve conter a origem sem barra final. Nunca versione credenciais.

## Arquitetura e dados

- `src/domain` contém modelos e a porta de persistência.
- `src/application` contém casos de uso financeiros.
- `src/presentation` contém controllers, DTOs e guards.
- `src/infrastructure/persistence` contém o adaptador PostgreSQL e migrations.
- `src/auth` contém a integração OIDC e as sessões.

O banco relaciona usuários a identidades, sessões, lançamentos, recorrências, ativos e pagamentos. A API utiliza sessões opacas em cookies HttpOnly. Mutações financeiras exigem Origin igual a `PUBLIC_ORIGIN`.

## Endpoints

Prefixo `/api/v1`.

| Método | Caminho |
| --- | --- |
| GET | /health |
| GET | /auth/google |
| GET | /auth/google/callback |
| GET | /auth/me |
| POST | /auth/logout |
| GET, PUT | /finance |
| GET, POST | /finance/transactions, /finance/rules, /finance/assets |
| PUT, DELETE | /finance/transactions/:id, /finance/rules/:id, /finance/assets/:id |
| PUT, DELETE | /finance/payments/:key |

Para aplicar migrations separadamente, exporte `DATABASE_URL` e execute `npm run migrate`.

## Migrations

As migrations ficam em `src/infrastructure/persistence/migrations` e são registradas em `index.ts` na ordem das dependências.

| Migration | Responsabilidade |
| --- | --- |
| `001-create-users` | Usuários |
| `002-create-auth-identities` | Identidades vinculadas aos provedores OIDC |
| `003-create-auth-sessions` | Sessões e índice de expiração |
| `004-create-auth-flows` | Tentativas temporárias de autenticação |
| `005-create-finance-transactions` | Lançamentos e índice por usuário/data |
| `006-create-finance-rules` | Regras de recorrência |
| `007-create-finance-assets` | Ativos da carteira |
| `008-create-finance-payments` | Marcações de pagamento |

Cada arquivo possui um ID estável. A tabela `schema_migrations` registra os IDs executados. O diretório `legacy` preserva o SQL das versões agrupadas anteriores. O executor reconhece `001-initial` e `002-auth` como cobertura das migrations equivalentes, evitando recriar tabelas em bancos existentes.

Para adicionar uma alteração, crie um novo arquivo numerado e registre-o em `index.ts`. Preserve os arquivos já aplicados. O executor aplica o lote pendente em uma transação com bloqueio PostgreSQL.

### Arquivo .env

A API carrega `.env` do diretório de execução. Variáveis já definidas no ambiente têm prioridade. Para rodar a API fora do Docker com PostgreSQL local, use uma URL com `localhost`, por exemplo `postgresql://usuario:senha@localhost:5432/maodevaca`. O prefixo `jdbc:` também é aceito, com `POSTGRES_USER` e `POSTGRES_PASSWORD` para credenciais ausentes na URL. No Docker Compose, o host do banco é `db`.

### Catálogo de categorias

`GET /api/v1/finance/categories` retorna `expense` e `income` com os nomes das categorias sugeridas. A API continua aceitando categorias em texto nos lançamentos para preservar registros existentes.

### Histórico de investimentos

As migrations 009 e 010 criam o histórico de aportes e as avaliações mensais informadas. A API aceita `contributions` e `valuations` no conjunto financeiro. Clientes antigos que omitem esses campos preservam o histórico. A avaliação representa o patrimônio informado pelo usuário.
