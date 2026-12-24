# PRD — Our Future

## 1. Visão do produto

O Our Future é uma plataforma privada para organização da vida financeira e planejamento de projetos compartilhados por um casal.

A aplicação centraliza informações que normalmente ficam distribuídas entre planilhas, aplicativos financeiros, listas de tarefas e anotações.

O objetivo é oferecer uma visão única sobre a situação financeira atual, metas futuras e andamento dos projetos.

## 2. Público-alvo

Dois usuários pertencentes ao mesmo ambiente compartilhado (*household*).

Cada usuário poderá possuir informações financeiras individuais e compartilhar outras informações com o parceiro.

## 3. Objetivos do MVP

- Permitir autenticação dos dois usuários.
- Criar um ambiente compartilhado.
- Controlar receitas e despesas.
- Separar dados individuais e compartilhados.
- Criar metas financeiras.
- Criar projetos.
- Organizar tarefas.
- Controlar listas de compras.
- Apresentar um dashboard consolidado.

## 4. Escopo funcional

### 4.1 Autenticação

Funcionalidades:

- Login.
- Logout.
- Recuperação de acesso.
- Cadastro ou convite do segundo usuário.
- Proteção de rotas privadas.

Critérios de aceite:

- Somente usuários autenticados podem acessar o sistema.
- Um usuário não pode acessar dados de outro household.
- O segundo usuário deve conseguir entrar no mesmo ambiente compartilhado.

### 4.2 Household

Representa o ambiente compartilhado do casal.

Funcionalidades:

- Criar household.
- Adicionar membro.
- Consultar membros.
- Identificar o usuário atual.
- Identificar o ambiente ativo.

Regras:

- Cada usuário deve estar associado a um household.
- Os dados compartilhados pertencem ao household.
- Os dados individuais continuam associados ao seu proprietário.

### 4.3 Dashboard

Apresentar uma visão geral da situação atual.

Indicadores iniciais:

- Saldo financeiro.
- Receitas do período.
- Despesas do período.
- Metas de economia.
- Projetos ativos.
- Tarefas pendentes.
- Compras planejadas.

O dashboard deve priorizar clareza e leitura rápida, sem excesso de gráficos.

### 4.4 Financeiro

Permitir o gerenciamento de receitas e despesas.

Funcionalidades:

- Cadastrar receita.
- Cadastrar despesa.
- Editar lançamento.
- Excluir lançamento.
- Consultar histórico.
- Filtrar por período.
- Filtrar por conta.
- Associar lançamento a um projeto.
- Identificar movimentações individuais e compartilhadas.

Informações de uma transação:

- Descrição.
- Valor.
- Tipo.
- Data.
- Conta financeira.
- Escopo.
- Responsável.
- Projeto relacionado, quando aplicável.

Regras:

- Valores monetários devem utilizar precisão decimal.
- Receitas e despesas devem ser contabilizadas separadamente.
- Transferências entre contas não devem ser tratadas como receitas ou despesas.
- O escopo individual ou compartilhado deve ser respeitado.

### 4.5 Metas financeiras

Permitir a criação de objetivos de economia.

Exemplos:

- Reserva para casamento.
- Construção da casa.
- Compra de móveis.
- Reserva de emergência.

Informações:

- Nome.
- Descrição.
- Valor desejado.
- Valor acumulado.
- Data objetivo.
- Escopo.
- Responsável.

A evolução futura deverá utilizar registros individuais de contribuição, em vez de depender exclusivamente de um campo de saldo acumulado.

### 4.6 Projetos

Permitir organizar grandes objetivos.

Tipos iniciais:

- Casamento.
- Construção.
- Casa.

Informações:

- Nome.
- Descrição.
- Tipo.
- Orçamento estimado.
- Data de início.
- Data prevista de conclusão.
- Status.

### 4.7 Tarefas

Permitir a organização das atividades relacionadas aos projetos.

Informações:

- Título.
- Descrição.
- Responsável.
- Projeto relacionado.
- Prazo.
- Status.

Status iniciais:

- A fazer.
- Em andamento.
- Concluída.

### 4.8 Lista de compras

Permitir organizar compras necessárias para os projetos.

Exemplos:

- Materiais de construção.
- Móveis.
- Eletrodomésticos.
- Itens de casamento.
- Decoração.

Informações:

- Nome.
- Categoria.
- Ambiente.
- Projeto relacionado.
- Preço estimado.
- Preço real.
- Status.

## 5. Requisitos não funcionais

### Segurança

- Autenticação obrigatória.
- Row Level Security (RLS).
- Isolamento entre households.
- Proteção dos dados individuais.
- Validação de permissões no banco.
- Nunca expor credenciais administrativas no frontend.

### Performance

- Consultas paginadas quando necessário.
- Evitar requisições desnecessárias.
- Índices nas colunas de filtragem.
- Componentes reutilizáveis.
- Carregamento progressivo de informações.

### Usabilidade

- Interface responsiva.
- Navegação simples.
- Formulários objetivos.
- Feedback visual para ações.
- Estados de carregamento, erro e vazio.

### Manutenção

- TypeScript.
- Código organizado por domínio.
- Validação centralizada.
- Migrations versionadas.
- Testes para regras críticas.

## 6. Fora do escopo do MVP

- Inteligência artificial.
- Integração bancária.
- Importação automática de extratos.
- Notificações push.
- Comparação automática de preços.
- RSVP público.
- Gestão avançada de fornecedores.
- Estoque avançado.
- Gestão avançada de contratos.
- Upload amplo de documentos.
- Relatórios avançados.
- Integração com calendários externos.

## 7. Critérios de sucesso

O MVP será considerado funcional quando:

- Os dois usuários conseguirem acessar o sistema.
- Dados individuais e compartilhados estiverem isolados corretamente.
- Receitas e despesas puderem ser cadastradas e consultadas.
- Metas financeiras puderem ser acompanhadas.
- Projetos e tarefas puderem ser gerenciados.
- Compras puderem ser organizadas.
- O dashboard apresentar informações consistentes.
- As principais regras de segurança estiverem testadas.