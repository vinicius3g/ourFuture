# Convidados — V1.1

## Situação

Implementado o cadastro básico da lista de convidados do casamento, com apenas
dois fluxos: adicionar e excluir. A migration
`supabase/migrations/20270102170000_wedding_guests.sql` foi aplicada ao projeto
Supabase vinculado em 2027-01-02, com autorização.

## Uso

No menu, escolha **Convidados**. Informe o nome, o lado (noiva, noivo ou
ambos) e a quantidade de acompanhantes, de 0 a 20. A lista é compartilhada
com os membros do ambiente, ordenada por nome, e mostra o total de convites e
de pessoas (convidados mais acompanhantes). A exclusão pede confirmação e é
definitiva.

Não há edição: para corrigir um convidado, exclua e adicione novamente.

## Regras e segurança

- O ambiente é obtido da sessão; o cliente não escolhe o `household_id`.
- RLS permite ler, inserir e excluir somente a membros do ambiente. Não há
  privilégio de `UPDATE`, portanto registros não podem ser alterados nem
  movidos para outro ambiente.
- A listagem carrega até 1.000 convidados; acima disso a interface informa
  erro em vez de omitir registros.

## Fora do escopo

Confirmação de presença, RSVP, contato, mesas e edição continuam no
[roadmap](./ROADMAP.md) da V1.1.

## Pendências

- Executar o E2E autenticado (`tests/e2e/authenticated.spec.ts`), que já cobre
  adicionar e excluir convidados, no projeto de testes autorizado.
