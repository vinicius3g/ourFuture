# Architecture — Our Future

## 1. Visão arquitetural

O projeto utilizará uma arquitetura de **monólito modular**.

A aplicação será construída em uma única base de código, organizada por domínios funcionais.

Essa abordagem permite começar com baixa complexidade e evoluir sem introduzir prematuramente microsserviços ou infraestrutura adicional.

## 2. Stack tecnológica

| Camada | Tecnologia |
|---|---|
| Framework | Next.js |
| Interface | React |
| Linguagem | TypeScript |
| Estilização | Tailwind CSS |
| Componentes | shadcn/ui |
| Formulários | React Hook Form |
| Validação | Zod |
| Backend / BaaS | Supabase |
| Banco de dados | PostgreSQL |
| Autenticação | Supabase Auth |
| Deploy | Vercel |
| Versionamento | GitHub |
| Testes unitários | Vitest |
| Testes E2E | Playwright |

## 3. Arquitetura lógica

```mermaid
flowchart TD
    USER[Usuários]
    UI[Next.js / React UI]
    MODULES[Módulos de domínio]
    SERVICES[Services / Use Cases]
    SUPABASE[Supabase Client]
    AUTH[Supabase Auth]
    DB[(PostgreSQL)]
    RLS[Row Level Security]

    USER --> UI
    UI --> MODULES
    MODULES --> SERVICES
    SERVICES --> SUPABASE
    SUPABASE --> AUTH
    SUPABASE --> DB
    DB --> RLS
```

## 4. Organização por domínio

Os módulos devem representar áreas de negócio.

- Finance: receitas, despesas e contas.
- Projects: projetos e objetivos.
- Tasks: atividades e responsabilidades.
- Purchases: lista de compras.
- Dashboard: consolidação das informações.

Cada módulo deve manter suas próprias regras e integrações.

## 5. Estrutura de diretórios

```text
our-future/
├── src/
│   ├── app/
│   │   ├── (auth)/          # login, senha e retorno de e-mail; cartão centralizado
│   │   │   └── login/
│   │   └── (app)/           # rotas autenticadas com navegação principal
│   │       ├── dashboard/
│   │       ├── financeiro/
│   │       ├── projetos/
│   │       ├── compras/
│   │       ├── metas/
│   │       ├── convidados/
│   │       └── ambiente/
│   ├── components/
│   │   ├── ui/
│   │   ├── layout/
│   │   └── shared/
│   ├── modules/
│   │   ├── finance/
│   │   ├── projects/
│   │   ├── tasks/
│   │   ├── purchases/
│   │   └── dashboard/
│   ├── lib/
│   │   ├── supabase/
│   │   └── utils/
│   └── shared/
│       ├── types/
│       └── constants/
├── supabase/
│   ├── migrations/
│   ├── seed.sql
│   └── tests/
├── docs/
├── tests/
│   ├── unit/
│   └── e2e/
├── .env.example
├── package.json
└── README.md
```

A estrutura deve crescer conforme a implementação. Não é necessário criar antecipadamente arquivos e diretórios vazios.

## 6. Responsabilidade das camadas

### App

Responsável por:

- Rotas.
- Layouts.
- Páginas.
- Composição de componentes.

### Components

Responsável por:

- Componentes visuais reutilizáveis.
- Layout.
- Elementos compartilhados da interface.

### Modules

Responsável por:

- Regras específicas do domínio.
- Hooks.
- Services.
- Schemas de validação.
- Tipos específicos.
- Componentes específicos do módulo.

### Lib

Responsável por:

- Configuração do Supabase.
- Utilitários.
- Integrações técnicas.
- Configurações compartilhadas.

### Shared

Responsável por:

- Tipos realmente compartilhados.
- Constantes globais.
- Contratos comuns entre módulos.

## 7. Estratégia de acesso aos dados

Os componentes visuais não devem concentrar consultas diretamente ao Supabase.

Fluxo recomendado:

```text
Page / Component
       |
       v
Hook / Controller
       |
       v
Service / Use Case
       |
       v
Supabase Client
       |
       v
PostgreSQL
```

Para operações simples, um service pode consultar diretamente o Supabase.

Não é necessário implementar Repository Pattern em todos os módulos desde o início.

A abstração deve surgir quando houver uma necessidade real.

## 8. Multi-tenancy

O household será a fronteira de isolamento dos dados.

Todas as entidades de negócio devem possuir `household_id`.

Os dados individuais devem possuir `owner_id`.

Os dados compartilhados devem pertencer ao household.

Regra conceitual:

```text
scope = personal
    -> owner_id obrigatório

scope = shared
    -> owner_id nulo
    -> household_id obrigatório
```

A autorização deve ser garantida no PostgreSQL por meio de RLS, não apenas pela interface.

## 9. Segurança

- Supabase Auth para autenticação.
- RLS em todas as tabelas de negócio.
- Políticas específicas para leitura, inserção, atualização e exclusão.
- Validação de household e titularidade.
- Chaves administrativas nunca expostas ao cliente.
- Testes para acesso autorizado e não autorizado.

## 10. Decisões arquiteturais

Não adicionar inicialmente:

- Microsserviços.
- NestJS.
- Redis.
- Filas.
- Redux.
- Docker.
- Prisma.
- APIs externas pagas.

Essas tecnologias poderão ser avaliadas caso surjam necessidades concretas.