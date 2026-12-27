# Development Guide — Our Future

## 1. Princípios de desenvolvimento

- Código simples e legível.
- TypeScript em todo o projeto.
- Componentes reutilizáveis.
- Responsabilidades bem definidas.
- Validação de dados.
- Segurança no banco.
- Evitar abstrações prematuras.
- Priorizar performance sem comprometer a manutenção.

## 2. Padrão de módulos

Cada módulo poderá seguir a estrutura:

```text
modules/
└── finance/
    ├── components/
    ├── hooks/
    ├── services/
    ├── schemas/
    ├── types/
    └── index.ts
```

Criar somente as pastas necessárias.

## 3. Formulários

Utilizar:

- React Hook Form.
- Zod.

Responsabilidades:

- Validar dados no frontend.
- Exibir mensagens de erro claras.
- Evitar submissões duplicadas.
- Garantir feedback de sucesso e erro.

A validação do frontend não substitui as restrições e políticas do banco.

## 4. Componentes

Priorizar:

- Componentes pequenos.
- Responsabilidade única.
- Composição.
- Reutilização quando houver necessidade real.
- Separação entre lógica de negócio e apresentação.

## 5. Consultas e mutations

As operações devem ficar em services ou hooks do módulo.

Exemplo conceitual:

```text
finance/
├── hooks/
│   └── use-transactions.ts
├── services/
│   └── transaction.service.ts
├── schemas/
│   └── transaction.schema.ts
└── types/
    └── transaction.types.ts
```

## 6. Testes

### Unitários

Utilizar Vitest.

Testar:

- Cálculos financeiros.
- Validações.
- Regras de negócio.
- Transformações de dados.

### Componentes

Utilizar Testing Library quando houver lógica ou interação relevante.

### E2E

Utilizar Playwright.

Fluxos prioritários:

- Login.
- Acesso ao dashboard.
- Cadastro de receita.
- Cadastro de despesa.
- Criação de projeto.
- Criação de tarefa.
- Cadastro de compra.

### Segurança

Testar explicitamente:

- Usuário sem autenticação.
- Usuário fora do household.
- Acesso a dados individuais de outro usuário.
- Alteração de household.
- Tentativa de acessar registros de outro ambiente.

## 7. Convenções

### Nomenclatura

- Componentes: PascalCase.
- Hooks: camelCase com prefixo `use`.
- Services: camelCase.
- Constantes: UPPER_SNAKE_CASE.
- Arquivos: kebab-case.

### Git

Branches sugeridas:

```text
main
develop
feature/finance-transactions
feature/project-management
fix/transaction-validation
```

Commits sugeridos:

```text
feat: add financial transactions
fix: correct transaction validation
refactor: simplify finance services
test: add transaction unit tests
docs: update architecture documentation
```

## 8. Ordem de implementação

### Sprint 0 — Fundação

- [x] Criar projeto Next.js.
- [x] Configurar TypeScript.
- [x] Configurar Tailwind.
- [x] Configurar shadcn/ui.
- [x] Criar repositório GitHub.
- [x] Dispor de projeto Supabase de desenvolvimento existente.
- [x] Configurar variáveis de ambiente locais.
- [x] Configurar cliente Supabase.
- [x] Configurar estrutura inicial.
- [x] Preparar migrations.

Fundação local validada com lint e build. Existe um remoto GitHub configurado
no Git, mas sua disponibilidade não foi verificada. A migration inicial foi
aplicada ao projeto Supabase de testes autorizado; RLS, privilégios e bloqueio
de leitura anônima foram verificados.

### Sprint 1 — Autenticação e segurança

- [x] Login.
- [x] Logout.
- [ ] Recuperação de acesso.
- [x] Household.
- [ ] Household members.
- [ ] Convite do segundo usuário.
- [ ] RLS inicial.
- [ ] Testes de autorização.

O código desses fluxos está preparado localmente, com testes de autorização
em PostgreSQL local. Login, logout e criação do primeiro ambiente foram
confirmados no projeto de testes. Os demais itens permanecem abertos até
validar e-mails, isolamento e fluxos completos no Supabase. Veja
[AUTHENTICATION](./AUTHENTICATION.md).

### Sprint 2 — Financeiro

- [ ] Contas.
- [ ] Receitas.
- [ ] Despesas.
- [ ] Histórico.
- [ ] Filtros.
- [ ] Separação individual e compartilhada.

Implementação local preparada para contas e lançamentos, com filtros e paginação,
e testes locais de integridade e isolamento. A migration foi aplicada ao projeto
Supabase de testes autorizado, assim como a segunda migration que registra o
criador como responsável. Os itens permanecem abertos até validar os fluxos
autenticados no Supabase. A associação a projetos depende de uma sprint futura.
Veja [FINANCE](./FINANCE.md).

### Sprint 3 — Projetos e organização

- [ ] Projetos.
- [ ] Tarefas.
- [ ] Responsáveis.
- [ ] Prazos.
- [ ] Status.

Projetos e tarefas foram implementados localmente e validados com testes de
isolamento, regras, lint, tipos e build. A migration foi aplicada ao Supabase
de testes autorizado, mas os fluxos com usuários autenticados ainda precisam
ser testados. Os itens permanecem abertos até essas validações.
Veja [PROJECTS](./PROJECTS.md).

### Sprint 4 — Compras e metas

- [ ] Lista de compras.
- [ ] Categorias.
- [ ] Preços.
- [ ] Metas financeiras.
- [ ] Acompanhamento.

Compras, metas e histórico de contribuições estão implementados localmente e
validados com testes de integridade e isolamento. A migration foi aplicada ao
Supabase de testes autorizado, mas os fluxos autenticados continuam pendentes.
Veja [PLANNING](./PLANNING.md).

### Sprint 5 — Dashboard e entrega

- [x] Dashboard.
- [x] Indicadores.
- [x] Responsividade.
- [x] Testes E2E.
- [x] Revisão de segurança.
- [ ] Deploy.

O dashboard consolidado foi preparado localmente em `/dashboard`, com resumo
mensal de receitas e despesas, saldo, metas, projetos ativos, tarefas pendentes
e compras planejadas. A interface usa layout responsivo e o login direciona ao
dashboard. Foram adicionados testes unitários do resumo e testes Playwright para
a página inicial e redirecionamentos anônimos. Foi realizada revisão de segurança
local; validação autenticada e deploy permanecem pendentes.

## 9. Definition of Done

Uma funcionalidade será considerada concluída quando:

- [ ] Implementação funcional.
- [ ] Tipagem adequada.
- [ ] Validação implementada.
- [ ] Tratamento de erros.
- [ ] Estados de carregamento.
- [ ] Regras de autorização testadas.
- [ ] Interface responsiva.
- [ ] Testes relevantes implementados.
- [ ] Documentação atualizada quando necessário.