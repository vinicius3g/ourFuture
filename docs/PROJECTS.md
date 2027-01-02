# Projetos e tarefas — Sprint 3

## Situação

O módulo está implementado localmente; a migration
`supabase/migrations/20261224190000_projects.sql` foi aplicada ao projeto
Supabase de testes autorizado. RLS e privilégios foram conferidos; um teste autenticado
validou criação de projeto e tarefa e bloqueio de leitura de projeto por usuário
de outro ambiente. As demais operações e cenários de isolamento permanecem pendentes.

## Uso e regras

No ambiente autenticado, acesse **Acessar projetos**. É possível criar e editar
projetos de casa, casamento ou construção, com descrição, orçamento opcional,
datas opcionais e status planejado, em andamento ou concluído. Valores são
decimais não negativos, com até duas casas e sem separador de milhares.

Cada projeto tem tarefas com título, descrição, prazo e responsável opcional.
O responsável, se selecionado, deve ser membro do ambiente. Os status são
**A fazer**, **Em andamento** e **Concluída**. Tarefas podem ser editadas,
movidas para outro projeto do mesmo ambiente ou excluídas.

Projetos e tarefas são compartilhados entre os membros. A exclusão de um
projeto é bloqueada enquanto houver tarefas ou compras vinculadas; remova ou
mova os vínculos primeiro. Listagens são paginadas em 25 itens. A lista de destinos ao
mover tarefas suporta até 1.000 projetos; se excedida, o detalhe informa erro
em vez de omitir opções silenciosamente.

## Pendências

- Validar criação, edição, movimentação, exclusão e isolamento autenticado no
  projeto de testes com dois membros e um usuário de outro ambiente.
- A associação financeira a projetos prevista no PRD permanece pendente;
  ela exige desenho que preserve a privacidade de lançamentos individuais.
- As validações pendentes das Sprints 1 e 2 continuam abertas.
