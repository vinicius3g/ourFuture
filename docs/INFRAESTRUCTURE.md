# Infrastructure — Our Future

## 1. Objetivo

Manter o sistema disponível com infraestrutura gratuita, utilizando serviços com planos free.

Meta inicial: R$ 0,00 de custo recorrente.

## 2. Serviços

| Serviço | Tecnologia | Finalidade |
|---|---|---|
| Frontend e aplicação | Vercel Hobby | Hospedagem |
| Banco de dados | Supabase Free | PostgreSQL |
| Autenticação | Supabase Auth | Login |
| Versionamento | GitHub Free | Repositório |
| Interface | shadcn/ui | Componentes |
| Framework | Next.js | Aplicação |

## 3. Arquitetura de deploy

```mermaid
flowchart TD
    DEV[Desenvolvedor]
    GITHUB[GitHub Repository]
    VERCEL[Vercel]
    SUPABASE[Supabase]
    DB[(PostgreSQL)]

    DEV --> GITHUB
    GITHUB --> VERCEL
    VERCEL --> SUPABASE
    SUPABASE --> DB
```

## 4. Ambientes

### Desenvolvimento

- Execução local.
- Projeto Supabase de desenvolvimento.
- Variáveis locais.
- Migrations versionadas.

### Produção

- Aplicação hospedada na Vercel.
- Projeto Supabase de produção.
- Variáveis configuradas no ambiente de deploy.
- Banco protegido por RLS.

Sempre que possível, utilizar projetos separados para desenvolvimento e produção.

## 5. Variáveis de ambiente

Arquivo `.env.example`:

```env
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
```

As variáveis devem ser preenchidas localmente e configuradas também na Vercel.

Não versionar `.env.local`.

A chave `service_role` não deve ser disponibilizada ao frontend.

## 6. Migrations

Toda alteração estrutural no banco deve ser versionada.

Exemplo:

```text
supabase/
└── migrations/
    ├── 0001_initial_schema.sql
    ├── 0002_household_members.sql
    ├── 0003_financial_accounts.sql
    └── 0004_transactions.sql
```

Evitar alterações manuais diretamente no banco de produção.

## 7. Backup

O plano gratuito pode não oferecer os mesmos recursos de backup dos planos pagos.

Estratégia inicial:

- Exportações periódicas do banco.
- Armazenamento seguro dos backups.
- Testes ocasionais de restauração.
- Nunca armazenar credenciais nos arquivos de backup versionados.

## 8. Limitações

Os planos gratuitos possuem cotas e condições de utilização.

Pontos de atenção:

- Limites de banco de dados.
- Limites de armazenamento.
- Limites de transferência.
- Pausa de projetos por inatividade.
- Limitações de backups.
- Termos de uso da hospedagem.

Os limites devem ser revisados antes do deploy e periodicamente.

## 9. Estratégia de custos

Não contratar serviços pagos no MVP.

Evitar:

- APIs externas com cobrança por requisição.
- Serviços de IA pagos.
- Armazenamento pago.
- Serviços de monitoramento pagos.
- Domínio próprio inicialmente.

Se o projeto passar a ter uso comercial ou exigir maior disponibilidade, revisar os termos e os planos contratados.