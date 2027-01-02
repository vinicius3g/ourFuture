# Roadmap — Our Future

## Estratégia

O desenvolvimento será incremental.

Cada versão deverá entregar funcionalidades utilizáveis, sem depender da conclusão de todos os módulos futuros.

---

## V1 — MVP

**Objetivo:** disponibilizar a primeira versão funcional do sistema.

### Autenticação e ambiente

- [ ] Login
- [ ] Logout
- [ ] Recuperação de acesso
- [ ] Convite do segundo usuário
- [ ] Criação do household
- [ ] Associação dos usuários ao household
- [ ] Proteção de rotas

### Financeiro

- [ ] Cadastro de contas
- [ ] Cadastro de receitas
- [ ] Cadastro de despesas
- [ ] Edição de lançamentos
- [ ] Exclusão de lançamentos
- [ ] Histórico financeiro
- [ ] Filtro por período
- [ ] Separação individual e compartilhada

### Metas

- [ ] Cadastro de metas
- [ ] Definição de valores
- [ ] Definição de prazo
- [ ] Acompanhamento do progresso

### Projetos

- [ ] Cadastro de projetos
- [ ] Tipos de projeto
- [ ] Orçamento estimado
- [ ] Status do projeto

### Tarefas

- [ ] Cadastro de tarefas
- [ ] Definição de responsáveis
- [ ] Definição de prazo
- [ ] Atualização de status

### Compras

- [ ] Cadastro de itens
- [ ] Categorias
- [ ] Ambientes
- [ ] Preço estimado
- [ ] Preço real
- [ ] Status de compra

### Dashboard

- [ ] Resumo financeiro
- [ ] Metas
- [ ] Projetos ativos
- [ ] Tarefas pendentes
- [ ] Compras planejadas

### Qualidade e segurança

- [ ] RLS em todas as tabelas
- [ ] Testes de autorização
- [ ] Testes unitários das regras críticas
- [ ] Testes E2E dos fluxos principais
- [ ] Deploy de produção
- [ ] Backup/exportação periódica do banco

---

## V1.1 — Wedding Planner

**Objetivo:** transformar o módulo de projetos em um organizador completo de casamento.

Funcionalidades:

- [x] Cadastro de convidados (adicionar e excluir; ver [GUESTS](./GUESTS.md))
- [ ] Controle de confirmação
- [ ] RSVP
- [ ] Fornecedores
- [ ] Orçamentos
- [ ] Checklist do casamento
- [ ] Pagamentos
- [ ] Controle de contratos
- [ ] Organização de cerimônia e recepção

---

## V1.2 — Construction Planner

**Objetivo:** acompanhar o planejamento e execução da construção.

Funcionalidades:

- [ ] Cadastro de etapas da construção
- [ ] Controle de materiais
- [ ] Orçamento por etapa
- [ ] Mão de obra
- [ ] Histórico de gastos
- [ ] Cronograma
- [ ] Documentos técnicos
- [ ] Acompanhamento da execução

---

## V1.3 — Home Management

**Objetivo:** organizar a estrutura e os itens da casa.

Funcionalidades:

- [ ] Cadastro de cômodos
- [ ] Móveis
- [ ] Eletrodomésticos
- [ ] Enxoval
- [ ] Inventário
- [ ] Comparação manual de produtos
- [ ] Controle de garantia
- [ ] Organização por ambiente

---

## V2 — Intelligence & Automation

**Objetivo:** adicionar inteligência e automação ao sistema.

Funcionalidades possíveis:

- [ ] Projeções financeiras
- [ ] Relatórios avançados
- [ ] Notificações
- [ ] Integração com calendário
- [ ] Comparação automática de preços
- [ ] Inteligência artificial
- [ ] Sugestões de economia
- [ ] Integrações externas

---

## Critérios para avançar de versão

Antes de iniciar um novo módulo, avaliar:

1. A versão atual está estável?
2. Existe uma necessidade real?
3. A funcionalidade gera valor?
4. A implementação não compromete módulos existentes?
5. A infraestrutura atual suporta a evolução?

A evolução deve ser orientada por necessidade, não apenas por possibilidade técnica.