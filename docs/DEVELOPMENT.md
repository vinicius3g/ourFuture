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

### Layout e tema

- As rotas autenticadas ficam em `src/app/(app)/`, cujo layout exibe a marca e
  a navegação principal (`src/components/layout/app-nav.tsx`). As telas de
  acesso ficam em `src/app/(auth)/`, centralizadas em um cartão. Os grupos não
  alteram as URLs.
- As páginas não definem largura máxima nem margens externas; o `<main>` usa
  apenas espaçamento vertical. Seções de conteúdo usam cartões
  (`rounded-xl border bg-card p-5 shadow-sm`).
- Use os tokens do tema em `src/app/globals.css` (`bg-primary`,
  `text-primary`, `text-muted-foreground`, `text-destructive`, `bg-card`,
  `border-input`) em vez de cores fixas do Tailwind.
- O layout e a navegação são apenas apresentação: a proteção das rotas continua
  no proxy, nas páginas e nas políticas RLS.

### Progressive Web App

- O manifesto é gerado por `src/app/manifest.ts`; abre no dashboard, usa modo
  `standalone`, define a identidade visual e atalhos do aplicativo.
- Ícones regulares, maskable e Apple são gerados a partir de
  `public/pwa-icon.svg` e ficam em `public/icons/`.
- `public/sw.js` pode armazenar somente recursos estáticos do mesmo site
  (`/_next/static/`, ícones e SVG). Ele não intercepta HTML, APIs, Supabase,
  requisições autenticadas, POSTs ou dados financeiros.
- O registro do service worker ocorre apenas no build de produção por
  `src/modules/pwa/components/pwa-register.tsx`. Navegadores elegíveis podem
  mostrar o botão "Instalar aplicativo" na navegação; no iPhone a instalação
  ocorre pelo menu Compartilhar do navegador.
- Instalação requer HTTPS, manifesto, ícones e uma versão publicada. Sem
  conexão, os dados privados e as páginas autenticadas continuam indisponíveis.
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

Os smoke tests podem ser executados com `npm run test:e2e`. O teste autenticado
fica desativado por padrão: cria três usuários sintéticos e dois ambientes no
Supabase, testa os fluxos e remove somente os registros criados pelo teste.
Execute-o somente após confirmar que o projeto é exclusivamente de testes,
sem dados reais, e obter autorização para criar e remover esses dados.

Com as variáveis locais do Supabase configuradas e o projeto de testes vinculado,
compile com `npm run build` e execute, no PowerShell:

```powershell
$env:OUR_FUTURE_E2E_TEST = "1"
$env:OUR_FUTURE_E2E_PROJECT_REF = (Get-Content .\supabase\.temp\project-ref -Raw).Trim()
npm run test:e2e
Remove-Item Env:\OUR_FUTURE_E2E_TEST
Remove-Item Env:\OUR_FUTURE_E2E_PROJECT_REF
```

O teste verifica se a URL configurada corresponde ao projeto indicado. Ele usa a
chave administrativa apenas no processo de teste, nunca no navegador, e não
envia convites por e-mail. Não compartilhe credenciais, tokens ou URLs de sessão.
Uma falha na limpeza é informada e exige investigação no ambiente de testes.
O teste autenticado utiliza um servidor de produção local na porta 4179; não
reutiliza nem encerra servidores preexistentes.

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
- [ ] Responsividade.
- [x] Testes E2E.
- [x] Revisão de segurança.
- [ ] Deploy.

O dashboard consolidado foi preparado localmente em `/dashboard`, com resumo
mensal de receitas e despesas, saldo, metas, projetos ativos, tarefas pendentes
e compras planejadas. A interface usa layout responsivo e o login direciona ao
dashboard. A migration do resumo foi aplicada ao Supabase de testes autorizado.
Testes Playwright autenticados validaram os fluxos principais e isolamento com
usuários sintéticos, além de ausência de rolagem horizontal nas telas testadas.
Ainda faltam revisão visual responsiva, fluxos reais de convite e recuperação,
validação de backup/restauração e deploy autorizado.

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

### Avaliação atual — 2026-12-27

Os itens acima são critérios para cada funcionalidade, não uma certificação
global do projeto. A situação atual do MVP é:

| Critério | Evidências e pendências |
|---|---|
| Implementação funcional | Login, dashboard e cadastros principais validados com usuários sintéticos no Supabase de testes; convite por e-mail e recuperação ainda não foram validados. |
| Tipagem adequada | `npx tsc --noEmit` e a checagem do build passaram; executar novamente a cada alteração. |
| Validação implementada | Schemas e restrições existem; fluxos principais foram executados com dados sintéticos; faltam os fluxos de convite e recuperação por e-mail. |
| Tratamento de erros | Existem mensagens de erro, inclusive para falha do resumo; revisar os fluxos integrados e indisponibilidade dos serviços. |
| Estados de carregamento | Há estados de carregamento nas páginas e ações principais; verificar todos os fluxos integrados. |
| Regras de autorização testadas | Testes locais e autenticados no Supabase cobrem dados pessoais, compartilhados, outro household e alteração indevida; os demais fluxos e operações ainda requerem validação. |
| Interface responsiva | Teste automatizado verificou rolagem horizontal em oito telas autenticadas com 320, 768 e 1.280 px; falta revisão visual e de acessibilidade completa. |
| Testes relevantes | Passaram 45 testes Vitest e quatro Playwright, incluindo login, dashboard, receitas, despesas, projetos, tarefas, compras e metas; convite e recuperação reais permanecem pendentes. |
| Documentação | Histórico e orientações atualizados; manter os resultados remotos e demais bloqueios registrados. |

Para concluir a entrega, validar convites e recuperação por e-mail, demais
operações e cenários de RLS; revisar visualmente a responsividade e
acessibilidade; confirmar backup/restauração e obter aprovação antes de deploy.
Não usar dados reais enquanto essas validações estiverem pendentes.