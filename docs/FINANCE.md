# Financeiro — Sprint 2

## Situação

O módulo está implementado localmente e a migration
`supabase/migrations/20261224170000_finance.sql` foi aplicada ao projeto
Supabase de testes autorizado. A migration adicional
`supabase/migrations/20261224180000_finance_creator.sql` também foi aplicada.
A configuração remota de RLS e privilégios foi conferida,
e um teste autenticado com usuários sintéticos validou a criação de contas,
receita e despesa e o isolamento básico do histórico e do resumo. Edição,
exclusão, filtros e demais cenários ainda precisam ser validados. A Sprint 1
também mantém pendências de convite, recuperação e validação com dois usuários.

## Uso

Após entrar e criar ou acessar um ambiente, escolha **Acessar financeiro**.
Crie uma conta individual ou compartilhada e selecione-a ao registrar receita
ou despesa. O lançamento herda a visibilidade da conta: individual é visível
apenas ao titular; compartilhada é visível e editável pelos membros do ambiente.
O histórico permite filtrar por conta e período, editar ou excluir lançamentos
e navegar por páginas de até 25 registros. O responsável é o membro que criou
o lançamento, inclusive para lançamentos compartilhados, e não muda na edição.

Informe valores positivos com até duas casas decimais, usando vírgula ou ponto
como separador decimal, sem separador de milhares. Os dias são tratados em UTC.
Contas não podem ser editadas ou excluídas nesta versão.

## Pendências

- Validar criação, edição, exclusão, filtros e isolamento autenticado no Supabase
  com dois membros e, para outro ambiente, um usuário separado.
- A associação de lançamentos a projetos depende do módulo de projetos.
- Não usar o módulo com dados reais antes de validar os fluxos e a segurança no
  ambiente pretendido.
