# Compras e metas — Sprint 4

## Situação

O módulo está implementado localmente; a migration
`supabase/migrations/20261224200000_purchases_goals.sql` foi aplicada ao
Supabase de testes autorizado. RLS e privilégios foram conferidos; teste
autenticado validou a criação de compra e meta, contribuições e a visibilidade
das metas e contribuições entre dois membros. Outras operações e cenários de
isolamento continuam pendentes.

## Compras

No ambiente autenticado, escolha **Acessar compras**. As compras são
compartilhadas e podem ter categoria, ambiente, projeto, preço estimado e preço
real opcionais. Status: planejada, em pesquisa ou comprada. Criar uma compra
não cria lançamento financeiro. Um projeto não pode ser excluído enquanto
tiver compras vinculadas; altere ou remova os vínculos antes de excluí-lo.

## Metas

Escolha **Acessar metas**. Metas podem ser individuais ou compartilhadas, e
o criador é seu responsável. O escopo não pode ser alterado após a criação.
Informe valor desejado positivo e, opcionalmente, descrição e data objetivo.
O acumulado começa em zero e aumenta por contribuições positivas individuais.

Contribuições são imutáveis e não podem ser corrigidas nem excluídas
individualmente. A interface pede confirmação antes de registrá-las. Excluir
uma meta apaga permanentemente também todo o seu histórico; a interface avisa
e pede confirmação antes de excluir.

A primeira operação que deixar o acumulado acima do valor desejado exige uma
justificativa, inclusive se isso ocorrer por redução do objetivo. Ela fica
registrada mesmo se o objetivo mudar; operações posteriores não exigem nova
justificativa. Percentuais são calculados sem ponto flutuante, com duas casas
decimais truncadas. Valores monetários aceitam vírgula ou ponto decimal, sem
separador de milhares.

## Pendências

- Validar criação, edição, contribuições, justificativa, exclusão e isolamento
  autenticado no Supabase com dois membros e um usuário de outro ambiente.
- A lista de projetos nas compras suporta até 1.000 projetos; se excedida,
  a interface informa erro em vez de omitir opções. As listagens são paginadas.
- As validações pendentes das Sprints 1 a 3 continuam abertas.
