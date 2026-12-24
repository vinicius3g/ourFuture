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
- [ ] Criar repositório GitHub.
- [x] Dispor de projeto Supabase de desenvolvimento existente.
- [x] Configurar variáveis de ambiente locais.
- [ ] Configurar cliente Supabase.
- [x] Configurar estrutura inicial.
- [ ] Preparar migrations.

Fundação local validada com lint e build. O endpoint do Supabase Auth respondeu
com as variáveis locais. Existe um cliente de navegador, mas a autenticação no
servidor e os fluxos completos ainda não estão implementados.

### Sprint 1 — Autenticação e segurança

- [ ] Login.
- [ ] Logout.
- [ ] Recuperação de acesso.
- [ ] Household.
- [ ] Household members.
- [ ] Convite do segundo usuário.
- [ ] RLS inicial.
- [ ] Testes de autorização.

### Sprint 2 — Financeiro

- [ ] Contas.
- [ ] Receitas.
- [ ] Despesas.
- [ ] Histórico.
- [ ] Filtros.
- [ ] Separação individual e compartilhada.

### Sprint 3 — Projetos e organização

- [ ] Projetos.
- [ ] Tarefas.
- [ ] Responsáveis.
- [ ] Prazos.
- [ ] Status.

### Sprint 4 — Compras e metas

- [ ] Lista de compras.
- [ ] Categorias.
- [ ] Preços.
- [ ] Metas financeiras.
- [ ] Acompanhamento.

### Sprint 5 — Dashboard e entrega

- [ ] Dashboard.
- [ ] Indicadores.
- [ ] Responsividade.
- [ ] Testes E2E.
- [ ] Revisão de segurança.
- [ ] Deploy.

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