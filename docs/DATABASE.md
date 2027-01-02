# Database — Our Future

## 1. Banco de dados

O banco utilizará PostgreSQL através do Supabase.

A modelagem inicial deve priorizar integridade referencial, isolamento entre usuários e possibilidade de evolução.

## 2. Convenções

- IDs utilizando UUID.
- Datas utilizando `timestamptz` quando houver horário.
- Valores monetários utilizando `numeric(14,2)`.
- Chaves estrangeiras explícitas.
- Índices para colunas de relacionamento e filtros.
- `created_at` e `updated_at` nas entidades principais.
- `household_id` nas entidades de negócio.

Nunca utilizar `FLOAT` ou `DOUBLE PRECISION` para valores monetários.

## 3. Entidades iniciais

### households

Representa o ambiente compartilhado.

| Campo | Tipo | Descrição |
|---|---|---|
| id | uuid | Identificador |
| name | text | Nome do ambiente |
| created_at | timestamptz | Criação |

### household_members

Relaciona usuários ao household.

| Campo | Tipo | Descrição |
|---|---|---|
| id | uuid | Identificador |
| household_id | uuid | Ambiente |
| user_id | uuid | Usuário autenticado |
| role | text | Papel do usuário |
| created_at | timestamptz | Criação |

### financial_accounts

Representa contas financeiras.

| Campo | Tipo | Descrição |
|---|---|---|
| id | uuid | Identificador |
| household_id | uuid | Ambiente |
| owner_id | uuid | Proprietário individual |
| name | text | Nome da conta |
| scope | data_scope | Individual ou compartilhada |
| created_at | timestamptz | Criação |

Contas compartilhadas devem utilizar `owner_id = NULL`.
Na implementação da Sprint 2, contas individuais pertencem ao usuário autenticado.
Contas podem ser criadas e consultadas; edição e exclusão ainda não estão disponíveis.

### transactions

Representa receitas e despesas.

| Campo | Tipo | Descrição |
|---|---|---|
| id | uuid | Identificador |
| household_id | uuid | Ambiente |
| account_id | uuid | Conta financeira |
| owner_id | uuid | Proprietário |
| created_by | uuid | Responsável: membro que criou o lançamento |
| project_id | uuid | Projeto relacionado (planejado; ainda não implementado) |
| description | text | Descrição |
| amount | numeric(14,2) | Valor |
| type | transaction_type | Receita ou despesa |
| scope | data_scope | Individual ou compartilhado |
| occurred_at | timestamptz | Data da movimentação |
| created_at | timestamptz | Criação |

Na migration financeira local, todo lançamento herda o household, o escopo e o
proprietário da conta. Chaves estrangeiras compostas e RLS garantem a
correspondência; `household_id`, `scope` e `owner_id` não podem ser alterados.
Membros podem editar e excluir lançamentos compartilhados; lançamentos individuais
ficam restritos ao titular. Os valores são positivos e não aceitam `NaN`.

A view `transaction_history` respeita a RLS de quem consulta e devolve o valor
decimal como texto, preservando centavos no JavaScript. As datas são tratadas
como dias UTC, entre 1900-01-01 e 9998-12-31. A associação a projetos ainda não foi implementada. Por decisão da pessoa
responsável pelo projeto, o responsável pelo lançamento é seu criador, definido
automaticamente e imutável. A migration financeira inicial foi aplicada ao
Supabase de testes, assim como a migration adicional que registra o criador.
Essa segunda migration se recusa a prosseguir se houver lançamentos
preexistentes cujo criador não possa ser inferido.

O dashboard utiliza `dashboard_financial_summary`, função `security invoker`
que soma no PostgreSQL os lançamentos visíveis pela RLS, no mês UTC solicitado,
e retorna receita, despesa e saldo do período como texto decimal. Não há limite
de 1.000 linhas no cálculo. A migration
`20261227040000_dashboard_financial_summary.sql` foi aplicada ao Supabase de
testes autorizado. Um teste autenticado validou o saldo para titular e outro
membro, respeitando o isolamento dos lançamentos individuais.

### savings_goals

Representa metas financeiras.

| Campo | Tipo | Descrição |
|---|---|---|
| id | uuid | Identificador |
| household_id | uuid | Ambiente |
| owner_id | uuid | Proprietário |
| created_by | uuid | Responsável que criou a meta |
| description | text | Descrição |
| name | text | Nome |
| target_amount | numeric(14,2) | Valor desejado |
| current_amount | numeric(14,2) | Valor acumulado |
| target_date | date | Data objetivo |
| scope | data_scope | Individual ou compartilhado |
| over_target_reason | text | Justificativa da primeira ultrapassagem |

Metas individuais são visíveis somente ao titular; compartilhadas são visíveis
aos membros. O criador é o responsável. A contribuição é registrada na tabela
`goal_contributions`, com autor, valor decimal positivo, justificativa opcional e
data. Contribuições não podem ser alteradas ou excluídas individualmente.
Excluir uma meta apaga também seu histórico, após confirmação na interface.

Operações transacionais bloqueiam a meta durante contribuições ou alteração do
objetivo, mantendo saldo e histórico coerentes. Na primeira vez que o saldo
ultrapassar o objetivo, inclusive ao reduzi-lo, uma justificativa é obrigatória
e permanece registrada mesmo se o objetivo mudar novamente. Views com
`security_invoker` retornam valores como texto decimal.

### projects

Representa projetos do casal.

| Campo | Tipo | Descrição |
|---|---|---|
| id | uuid | Identificador |
| household_id | uuid | Ambiente |
| name | text | Nome |
| description | text | Descrição |
| type | project_type | Tipo |
| budget | numeric(14,2) | Orçamento |
| status | project_status | Planejado, em andamento ou concluído |
| start_date | date | Início |
| target_date | date | Previsão |
| created_at / updated_at | timestamptz | Criação e atualização |

Projetos são compartilhados entre membros do household. O orçamento é opcional,
não negativo e transmitido como texto decimal na view `project_list`, que usa
`security_invoker`. Uma previsão não pode preceder o início. Excluir projeto
com tarefas ou compras vinculadas é bloqueado.

### tasks

Representa tarefas.

| Campo | Tipo | Descrição |
|---|---|---|
| id | uuid | Identificador |
| household_id | uuid | Ambiente |
| project_id | uuid | Projeto |
| assigned_to | uuid | Responsável |
| title | text | Título |
| description | text | Descrição |
| status | task_status | Status |
| due_date | date | Prazo |
| created_at / updated_at | timestamptz | Criação e atualização |

Toda tarefa pertence a um projeto do mesmo household; seu responsável é
opcional e, quando informado, deve ser membro do mesmo ambiente. Os membros
podem editar, mover e excluir tarefas. As chaves estrangeiras compostas, RLS e
privilégios restritos de coluna garantem isolamento também fora da interface.

### purchases

Representa itens da lista de compras.

| Campo | Tipo | Descrição |
|---|---|---|
| id | uuid | Identificador |
| household_id | uuid | Ambiente |
| project_id | uuid | Projeto |
| name | text | Nome |
| category | text | Categoria |
| room | text | Ambiente |
| estimated_price | numeric(14,2) | Preço estimado |
| actual_price | numeric(14,2) | Preço real |
| status | text | Status |
| created_at / updated_at | timestamptz | Criação e atualização |

Compras são compartilhadas no household e podem ter projeto opcional do mesmo
ambiente. Os preços são opcionais, não negativos e apresentados como texto
decimal pela view `purchase_list`. Status: planejada, em pesquisa ou comprada.

### wedding_guests

Representa a lista de convidados do casamento.

| Campo | Tipo | Descrição |
|---|---|---|
| id | uuid | Identificador |
| household_id | uuid | Ambiente |
| name | text | Nome (1 a 200 caracteres) |
| side | guest_side | Lado: `bride`, `groom` ou `both` |
| companions | smallint | Acompanhantes, de 0 a 20 |
| created_at | timestamptz | Criação |

Convidados são compartilhados no household. Membros podem ler, inserir e
excluir; não há privilégio nem política de `UPDATE`.

## 4. Tipos de domínio

```sql
CREATE TYPE data_scope AS ENUM (
  'personal',
  'shared'
);

CREATE TYPE transaction_type AS ENUM (
  'income',
  'expense'
);

CREATE TYPE project_type AS ENUM (
  'wedding',
  'construction',
  'home'
);

CREATE TYPE project_status AS ENUM (
  'planned',
  'in_progress',
  'done'
);

CREATE TYPE task_status AS ENUM (
  'todo',
  'in_progress',
  'done'
);

CREATE TYPE guest_side AS ENUM (
  'bride',
  'groom',
  'both'
);
```

## 5. Relacionamentos

```mermaid
erDiagram
    HOUSEHOLDS ||--o{ HOUSEHOLD_MEMBERS : contains
    HOUSEHOLDS ||--o{ FINANCIAL_ACCOUNTS : owns
    HOUSEHOLDS ||--o{ TRANSACTIONS : contains
    HOUSEHOLDS ||--o{ SAVINGS_GOALS : owns
    SAVINGS_GOALS ||--o{ GOAL_CONTRIBUTIONS : contains
    HOUSEHOLDS ||--o{ PROJECTS : contains
    HOUSEHOLDS ||--o{ TASKS : contains
    HOUSEHOLDS ||--o{ PURCHASES : contains
    HOUSEHOLDS ||--o{ WEDDING_GUESTS : invites

    FINANCIAL_ACCOUNTS ||--o{ TRANSACTIONS : records
    PROJECTS ||--o{ TRANSACTIONS : receives
    PROJECTS ||--o{ TASKS : organizes
    PROJECTS ||--o{ PURCHASES : organizes
```

## 6. Segurança e RLS

Todas as tabelas de negócio devem possuir RLS habilitado.

As políticas devem validar:

1. O usuário está autenticado.
2. O usuário pertence ao household do registro.
3. O registro pertence ao escopo individual ou compartilhado correto.
4. O usuário possui autorização para executar a operação.
5. O usuário não consegue alterar `household_id` ou `owner_id` para obter acesso indevido.

Regras para dados individuais:

```text
Usuário pertence ao household
AND
registro.owner_id = auth.uid()
```

Regras para dados compartilhados:

```text
Usuário pertence ao registro.household_id
AND
registro.scope = 'shared'
```

Essas condições são conceituais. As políticas reais devem ser implementadas e testadas separadamente para cada operação CRUD.

## 7. Integridade referencial

Relacionamentos entre entidades devem garantir que os registros pertençam ao mesmo household.

Exemplo: uma transação não pode estar vinculada a uma conta ou projeto de outro household.

Uma estratégia é utilizar chaves únicas compostas e foreign keys compostas envolvendo `household_id`.

## 8. Evoluções futuras

Entidades que poderão ser adicionadas:

- `transfers`
- `wedding_suppliers`
- `construction_stages`
- `construction_materials`
- `rooms`
- `documents`
- `purchase_installments`

Não implementar essas entidades até que exista necessidade funcional.