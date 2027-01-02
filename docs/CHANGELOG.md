# Registro de desenvolvimento

Este arquivo registra alterações significativas, validações e bloqueios.
Não inclua credenciais, dados pessoais ou dados financeiros reais.
Adicione entradas datadas; diferencie trabalho concluído de pendências.

## 2026-12-24 — Organização inicial

- Documentação existente revisada: produto, arquitetura, banco, infraestrutura,
  roadmap e desenvolvimento.
- Criadas orientações para agentes e uma regra de contexto para o editor.
- Corrigido no índice o caminho do documento de infraestrutura existente.
- Iniciada a preparação da fundação Next.js prevista na Sprint 0; a conclusão
  e as verificações serão registradas em entrada posterior.
- Ainda não há projeto Supabase, repositório GitHub ou deploy configurado neste
  diretório; a criação de serviços externos depende de confirmação.

## 2026-12-24 — Fundação local

- Gerado projeto Next.js com TypeScript, Tailwind e ESLint; configurado shadcn/ui.
- Criada página inicial informativa, sem apresentar o MVP como concluído.
- Adicionados dependências do Supabase, exemplo de variáveis e cliente de
  navegador que informa erro quando a configuração está ausente. Ainda não há
  projeto remoto, autenticação, cliente de servidor ou conexão validada.
- Atualizado o progresso da Sprint 0 apenas para itens implementados.
- Validados `npm run lint`, `npx tsc --noEmit` e `npm run build`; a página inicial
  respondeu HTTP 200 no servidor local. O build exibiu um aviso sobre um lockfile
  fora do projeto, no diretório pessoal; a geração foi concluída.
- O gerador recomendou ESLint 10, mas plugins da configuração Next.js indicaram
  incompatibilidade de peer dependency. Adotado ESLint 9, que o npm informou
  estar fora de suporte; revisar a atualização quando os plugins forem compatíveis.
- Pendentes: configurar o projeto Supabase e variáveis reais, preparar migrations,
  criar repositório remoto e implementar as demais sprints.

## 2026-12-24 — Decisão de acesso

- A pessoa responsável informou que já possui um projeto Supabase.
- O primeiro usuário deverá receber um convite administrativo pelo Supabase;
  o convite do segundo usuário será tratado no fluxo da aplicação.
- A configuração local e a validação da conexão com esse projeto ainda estão
  pendentes. Não registrar credenciais neste histórico.

## 2026-12-24 — Conexão de desenvolvimento

- A pessoa responsável configurou as variáveis locais e confirmou que o projeto
  Supabase é de desenvolvimento, sem dados reais.
- O endpoint de configuração do Supabase Auth respondeu HTTP 200; valores de
  credenciais e resposta não foram registrados.
- Nenhuma alteração foi aplicada ao banco remoto. A conexão verificada não
  comprova funcionamento de login, convites, RLS ou operações de dados.

## 2026-12-24 — Sprint 1 preparada localmente

- Confirmado que não havia migrations; criada migration para ambientes,
  membros, convites, políticas RLS e operações autorizadas no banco.
- Criados clientes SSR, renovação de sessão, login, logout, recuperação de senha
  e confirmação de links; rotas privadas exigem identidade verificada.
- Implementados criação de ambiente e convite por e-mail no servidor, conforme
  escolha da pessoa responsável. A chave administrativa não é exposta ao cliente.
- Criados testes com Vitest e PostgreSQL local via PGlite para isolamento,
  permissões, convites e confirmação de links. `npm test` passou com 11 testes.
- `npm run lint`, `npx tsc --noEmit` e `npm run build` passaram; as rotas públicas
  e os redirecionamentos de acesso anônimo foram verificados por HTTP local.
- Confirmado um remoto GitHub configurado, sem verificar sua disponibilidade.
- Ainda não foram aplicadas migrations ao Supabase nem testados envio de e-mail,
  login real ou RLS no projeto remoto. As variáveis para envio de convites ainda
  precisam ser configuradas. Veja [AUTHENTICATION](./AUTHENTICATION.md).

## 2026-12-24 — Migration no ambiente de testes

- Com autorização explícita após confirmação do destino identificado pelo CLI
  como branch `production` de um projeto de testes sem dados reais, vinculou-se
  o Supabase CLI ao projeto indicado na configuração local.
- A prévia indicou apenas a migration esperada e uma consulta de leitura não
  encontrou conflitos de nomes. A migration foi aplicada sem atualizar o Vault.
- Verificados no banco remoto o registro da migration, RLS nas três tabelas,
  funções e permissões restritas. Uma leitura anônima pela API foi bloqueada.
- Confirmada exigência de confirmação de e-mail; o cadastro público ainda está
  habilitado e precisa ser desativado. Login, convites, recuperação e isolamento
  com usuários reais de teste continuam pendentes de validação.
- Inicializada a configuração local do Supabase CLI. Não foi enviado
  `supabase config push` nem alterada a configuração remota do Auth.

## 2026-12-24 — Restrição de cadastros

- A pessoa responsável desativou o cadastro público e o acesso anônimo no
  Supabase. A configuração pública do Auth confirmou ambos desativados e
  a confirmação de e-mail habilitada.
- A configuração dos templates, SMTP, chave administrativa local e os testes
  de usuários e convites continuam pendentes.

## 2026-12-24 — Configuração local de convites

- A pessoa responsável adicionou a URL local e a chave administrativa ao arquivo
  local ignorado pelo Git; foi verificada apenas a presença, sem expor a chave
  nem validar suas permissões remotamente.
- Acrescentado redirecionamento para confirmação quando o convite administrativo
  inicial utilizar a URL raiz do site.

## 2026-12-24 — E-mails padrão do Supabase

- A edição de templates foi bloqueada no plano atual. Por escolha da pessoa
  responsável, o fluxo foi adaptado para os e-mails padrão do Supabase.
- O retorno da sessão pelo navegador exige confirmação explícita, remove o
  fragmento do histórico e valida a sessão no Supabase antes de salvá-la.
- Registrada como evolução futura a configuração de SMTP próprio. Links padrão
  podem ser consumidos por verificadores automáticos de e-mail; o serviço SMTP
  padrão também restringe destinatários e volume.
- Pendente configurar os destinos `/auth/retorno` e `/auth/retorno/**` no
  Supabase e validar o fluxo completo com usuários de teste.

## 2026-12-24 — Validação do retorno padrão

- A pessoa responsável informou ter adicionado os destinos de retorno no
  Supabase. O código foi validado com 13 testes, lint, verificação de tipos e
  build.
- Em navegador local, um retorno simulado exibiu a confirmação e removeu o
  fragmento da URL. Isso não substitui o teste de um e-mail e sessão reais.
- Continuam pendentes o convite inicial, os fluxos reais com dois usuários e
  o teste de isolamento autenticado no Supabase.

## 2026-12-24 — Primeiro acesso real

- A pessoa responsável informou ter aceitado o convite inicial, definido a
  senha e criado o ambiente pelo aplicativo.
- Consulta de leitura ao projeto de testes confirmou um ambiente e um membro
  responsável, sem registrar identificadores ou endereços.
- O convite ao segundo usuário, recuperação, logout e isolamento autenticado
  entre usuários ainda precisam de testes completos.

## 2026-12-24 — Convite pendente

- Consulta agregada confirmou que existe um convite válido pendente; ainda não
  há segundo membro nem aceite registrado. Não foram lidos endereços.
- O aceite no aplicativo precisa ser confirmado antes de considerar o fluxo
  de dois usuários concluído.

## 2026-12-24 — Limite de envio

- O terminal informou `over_email_send_rate_limit`: o Supabase recusou novas
  mensagens por limite de envio. A consulta posterior confirmou que as
  reservas malsucedidas foram canceladas e não há segundo membro.
- A interface agora diferencia limite de envio e destinatário não autorizado,
  e informa caso o cancelamento de uma reserva falhe.
- Ajustadas as páginas autenticadas para aguardar a requisição antes de
  inicializar o cliente, conforme o aviso de prerenderização do Next.js.
- Verificados 16 testes, lint, tipos e build. O envio deverá ser repetido após
  o limite expirar; SMTP próprio permanece como evolução futura.

## 2026-12-24 — Login e logout

- A pessoa responsável confirmou saída e novo login com a conta inicial.
- Após recarregar a aplicação, informou que o aviso de renderização não
  reapareceu.

## 2026-12-24 — Sprint 2 financeira preparada localmente

- Criadas tabelas de contas e lançamentos, políticas RLS, restrições de
  integridade e view de histórico na migration financeira local. A escolha
  confirmada foi que cada lançamento tem o mesmo escopo de sua conta.
- Implementados cadastro de contas, receitas e despesas, edição e exclusão,
  histórico com filtros e paginação, e proteção de rota. Valores são tratados
  como texto decimal na aplicação, sem conversão para ponto flutuante.
- Criados testes locais para validação de valores e datas, operações, filtros,
  paginação, RLS e tentativas de acesso ou alteração indevidos.
- Validados 25 testes, lint, tipos e build. No servidor local temporário, acesso
  anônimo a `/financeiro` retornou redirecionamento HTTP 307 para o login.
  O build manteve o aviso preexistente sobre um lockfile fora do projeto.
- Testes autenticados com dois membros e outro ambiente continuam pendentes, assim
  como a futura associação a projetos. As pendências da Sprint 1 continuam abertas.

## 2026-12-24 — Migration financeira no projeto de testes

- Com autorização explícita e confirmação de que o projeto rotulado como
  `production` é de testes, conferidos o vínculo, o histórico de migrations,
  a ausência de objetos conflitantes e a prévia da operação.
- Aplicada somente a migration financeira, sem atualizar o Vault. Confirmados
  seu registro, RLS e políticas em ambas as tabelas, view com `security_invoker`,
  bloqueio de leitura anônima da view e proibição de alterar household,
  proprietário e escopo por privilégios de coluna.
- As verificações remotas foram de configuração; não substituem testes reais
  de cadastro, edição, exclusão e isolamento entre usuários autenticados.

## 2026-12-24 — Responsável pelo lançamento

- Por escolha da pessoa responsável, o criador de um lançamento é registrado
  automaticamente como responsável, inclusive para lançamentos compartilhados;
  edições não alteram esse vínculo.
- Criada segunda migration local para o vínculo imutável e sua exibição no
  histórico. A migration interrompe a operação se houver lançamentos anteriores,
  pois seu criador não pode ser atribuído com segurança. Uma contagem de leitura
  no projeto de testes indicou zero lançamentos no momento da verificação.
- Com autorização específica, reconfirmados o destino, zero lançamentos e uma
  prévia contendo apenas essa migration. Ela foi aplicada sem alterar o Vault.
- Confirmados remotamente o registro da migration, o valor padrão `auth.uid()`,
  a obrigatoriedade, a chave de membro e a ausência de permissões de inserção ou
  alteração direta do responsável. Os 25 testes, lint, tipos e build passaram
  após a mudança; a validação funcional autenticada continua pendente.

## 2026-12-24 — Sprint 3 preparada localmente

- Criados projetos compartilhados e tarefas vinculadas, com tipos, orçamento
  decimal, datas, status e responsável opcional do mesmo ambiente. A pessoa
  responsável escolheu status de projeto planejado, em andamento e concluído,
  e bloqueio de exclusão de projeto com tarefas.
- Implementadas rotas, formulários, criação, edição, exclusão, movimentação de
  tarefas, paginação, validação e políticas RLS com chaves compostas para
  impedir associações entre ambientes.
- Passaram 32 testes, lint, tipos e build. Um servidor temporário confirmou
  redirecionamento HTTP 307 ao login em ambas as rotas de projetos sem sessão.
  O build manteve o aviso preexistente sobre lockfile fora do projeto.
- Testes autenticados com dois membros e outro ambiente permanecem pendentes,
  assim como as validações das Sprints 1 e 2. A associação financeira a projetos
  não foi antecipada: precisa preservar a privacidade dos lançamentos individuais.

## 2026-12-24 — Migration de projetos no ambiente de testes

- Com autorização explícita e confirmação de que o projeto rotulado como
  `production` é de testes, conferidos o vínculo, o histórico, a ausência de
  objetos conflitantes e a prévia contendo apenas a migration da Sprint 3.
- Aplicada a migration sem alterar o Vault. Confirmados seu registro, RLS e
  quatro políticas em cada tabela, view com `security_invoker`, leitura anônima
  bloqueada, household imutável e chaves compostas para projeto e responsável.
- Essas verificações de configuração não substituem o teste funcional e o
  isolamento entre usuários autenticados no Supabase.

## 2026-12-24 — Sprint 4 preparada localmente

- Implementadas compras compartilhadas, com categoria, ambiente e projeto
  opcionais, preços e status planejada, em pesquisa ou comprada. Projetos com
  compras vinculadas não podem ser excluídos até remover ou mover os vínculos.
- Implementadas metas individuais e compartilhadas, com criador responsável e
  contribuições positivas imutáveis. A primeira ultrapassagem do objetivo,
  inclusive por redução dele, requer justificativa. Exclusão permanente da meta
  e de seu histórico exige confirmação na interface, conforme escolha recebida.
- Criadas políticas RLS, chaves compostas e operações transacionais com bloqueio
  da meta para manter saldo, histórico e regra de justificativa coerentes.
- Passaram 40 testes, lint, tipos e build. Um servidor temporário confirmou
  redirecionamento HTTP 307 ao login em compras e metas sem sessão. O build
  manteve o aviso preexistente sobre lockfile fora do projeto.
- Testes autenticados com dois membros e outro ambiente continuam pendentes,
  assim como as validações das sprints anteriores e a associação financeira a
  projetos.

## 2026-12-24 — Migration de compras e metas no ambiente de testes

- Com autorização explícita e confirmação de que o projeto rotulado como
  `production` é de testes, conferidos o vínculo, o histórico, a ausência de
  objetos conflitantes e a prévia contendo apenas a migration da Sprint 4.
- Aplicada a migration sem alterar o Vault. Confirmados seu registro, RLS nas
  três tabelas, views com `security_invoker`, leitura anônima bloqueada e
  privilégios que impedem alteração direta do saldo, da justificativa e das
  contribuições. A função de contribuição é executável por membros autenticados,
  mas não por usuários anônimos.
- Essas verificações de configuração não substituem o teste funcional, de
  concorrência e de isolamento entre usuários autenticados no Supabase.

## 2026-12-26 — Sprint 5 preparada localmente

- Criado dashboard autenticado em `/dashboard`, com saldo mensal, receitas,
  despesas, metas, projetos ativos, tarefas pendentes e compras planejadas.
- O dashboard consulta apenas dados visíveis pelas RLS existentes e calcula
  indicadores monetários em centavos inteiros, sem conversão de ponto flutuante.
- O login agora direciona para o dashboard, e a navegação principal foi ampliada
  para desktop e telas menores.
- Adicionados testes unitários do módulo e testes Playwright de smoke para a
  página pública e proteção de rotas privadas.
- `npm run lint`, `npx tsc --noEmit`, `npm run build`, 43 testes Vitest e dois
  testes Playwright passaram localmente.
- A revisão de segurança apontou possível exposição de contribuições pessoais e
  motivou a migration local `20261226190000_fix_personal_goal_contributions_rls.sql`.
  Verificação posterior não reproduziu a exposição; veja a retificação abaixo.
- Validação autenticada com usuários reais e deploy permanecem pendentes.
  Alterações de produção exigem confirmação explícita da pessoa responsável.

## 2026-12-26 — Auditoria local e retificação

- Criado registro de auditoria de segurança local, ignorado pelo Git, com riscos,
  medidas, validações e pendências conhecidos. Não registrar dados sensíveis.
- Retificada a conclusão anterior: teste local com as políticas originais não
  reproduziu leitura de contribuições pessoais por outro membro; a subconsulta
  já estava sujeita à RLS de metas. A migration adicional permanece como defesa
  em profundidade e não foi aplicada remotamente.
- O teste local verificou titular, parceiro, usuário externo e acesso anônimo;
  a verificação autenticada no Supabase continua pendente.

## 2026-12-27 — Verificação da Definition of Done

- Revisados os critérios de conclusão e registradas as evidências locais e
  pendências integradas em [DEVELOPMENT](./DEVELOPMENT.md); os itens incompletos
  da Sprint 5 permanecem abertos.
- Corrigido o resumo financeiro do dashboard, que antes somava apenas os
  primeiros 1.000 lançamentos e podia perder precisão em somas grandes. A nova
  função SQL soma valores decimais no banco sob RLS e retorna texto; a migration
  é local e precisa ser aplicada ao ambiente autorizado antes do dashboard.
- Acrescentados testes com 1.001 lançamentos, valores acima do limite seguro de
  inteiros do JavaScript, saldo negativo, limites do mês, diferentes titulares,
  outro ambiente e acesso anônimo. O dashboard informa valores do mês em UTC,
  escopo visível e limite de itens nas listas.
- Playwright usa servidor próprio na porta 4179, sem reutilizar servidores
  preexistentes; incluída verificação do login em 320 px.
- Passaram 45 testes Vitest, três testes Playwright, lint, tipos e build. A
  asserção adicional de saldo negativo passou no teste de banco direcionado.
  O build manteve o aviso preexistente sobre lockfile fora do repositório.
- Não foram aplicadas migrations remotas nem feitos testes autenticados no
  Supabase, deploy ou alterações de produção.

## 2026-12-27 — Migrations no Supabase de testes

- Após confirmação de que o projeto vinculado, identificado pelo CLI como
  `production`, é de testes sem dados reais, e autorização específica da pessoa
  responsável, revisados o histórico e a prévia das duas migrations pendentes.
- Aplicadas `20261226190000_fix_personal_goal_contributions_rls.sql` e
  `20261227040000_dashboard_financial_summary.sql`, sem atualizar o Vault.
- Confirmados o histórico remoto, a existência da política de contribuições e
  a função de resumo como `security invoker`, executável por `authenticated`
  e não por `anon`. A verificação de configuração não substitui testes
  funcionais autenticados ou de isolamento.
- Deploy não autorizado e não executado.

## 2026-12-27 — Fluxos autenticados no ambiente de testes

- Implementado E2E Playwright opt-in para o projeto de testes explicitamente
  confirmado. Ele cria usuários e ambientes sintéticos isolados, sem enviar
  e-mails, executa os fluxos e remove os registros criados pelo próprio teste.
- Validados login e logout, dashboard, contas individuais e compartilhadas,
  receita, despesa, projeto, tarefa, compra e meta. O teste verificou o resumo
  financeiro e o isolamento de transações, metas e contribuições entre membros,
  acesso a projeto por usuário de outro ambiente e bloqueio de alteração do
  household. O segundo membro foi preparado administrativamente, portanto o
  teste não valida o envio ou aceite de convites.
- Verificada ausência de rolagem horizontal em oito telas autenticadas com 320,
  768 e 1.280 px; isso não substitui uma revisão visual e de acessibilidade.
- Passaram quatro testes Playwright, 45 testes Vitest, lint e tipos. Uma consulta
  agregada confirmou a limpeza dos usuários e ambientes sintéticos após os
  testes. O build local existente foi usado no E2E; não foi executado novo build.
- Pendentes: convite e recuperação reais por e-mail, demais operações e cenários
  de RLS, revisão visual e de acessibilidade, backup/restauração e deploy, que
  não foi autorizado.

## 2027-01-02 — Layout base e tema visual

- Rotas reorganizadas em grupos sem alterar URLs: `(app)` para as telas
  autenticadas e `(auth)` para login, definição e recuperação de senha e
  retorno de e-mail.
- Criado layout autenticado com marca e navegação principal
  (`components/layout/app-nav.tsx`), com ícones e `aria-current` no item ativo.
  A navegação fica na lateral a partir de 768 px e, em telas menores, no topo
  com rolagem horizontal. Removidas as navegações duplicadas do dashboard e do
  ambiente e os links "Voltar ao ambiente".
- Como Cache Components está ativo, `usePathname()` é lido dentro de
  `<Suspense>`; o fallback mostra o mesmo menu sem item ativo.
- Telas de acesso e página inicial exibidas em cartão centralizado com a marca.
- Tema do shadcn ajustado para verde como cor principal, fundo neutro quente e
  fonte do sistema (sem Google Fonts, para não depender de rede no build).
  Cores fixas (`emerald`, `stone`, `red`, `white`) trocadas pelos tokens do
  tema; seções de conteúdo passaram a usar cartões; campos ganharam foco visível.
- Não houve mudança de autorização: proxy, verificações nas páginas e RLS
  permanecem iguais.
- Passaram lint, `npx tsc --noEmit`, `npm run build`, 45 testes Vitest e três
  testes Playwright; o E2E autenticado foi ignorado por exigir autorização
  explícita. Conferidos visualmente a página inicial, o login (1.280 e 360 px)
  e o layout autenticado por uma rota temporária com dados fictícios, removida
  em seguida, sem rolagem horizontal em 360 px.
- Pendentes: revisão visual das telas autenticadas com dados reais de teste,
  revisão de acessibilidade (contraste e navegação por teclado) e tema escuro,
  que não foi ajustado.

## 2027-01-02 — Lista de convidados

- A pessoa responsável pediu o cadastro de convidados (item da V1.1) apenas com
  adicionar e excluir, lista compartilhada e campos nome, lado e acompanhantes.
- Criada a migration `20270102170000_wedding_guests.sql`: tipo `guest_side` e
  tabela `wedding_guests` com RLS para membros do ambiente, inserção restrita
  às colunas de negócio e sem privilégio de `UPDATE`.
- Criados o módulo `src/modules/guests`, a rota `/convidados` (protegida no
  proxy e incluída na navegação) com totais de convites e pessoas e exclusão
  com confirmação. A listagem informa erro acima de 1.000 convidados.
- Adicionados testes de banco (isolamento entre ambientes, restrições, ausência
  de edição e bloqueio de `anon`) e das actions, schemas e listagem. O E2E
  autenticado passou a cobrir adicionar e excluir convidado e a limpar a tabela.
- Passaram lint, `npx tsc --noEmit`, `npm run build`, 50 testes Vitest e três
  testes Playwright (executados com `next start`, porque um `next dev` da
  pessoa responsável ocupava o diretório). O E2E autenticado não foi executado.
- Com autorização, a migration foi aplicada com `supabase db push` ao projeto
  vinculado, identificado pelo CLI como production. Confirmados o registro no
  histórico remoto e a negação de leitura e inserção para `anon` (42501).
- Pendentes: E2E autenticado no projeto de testes; RSVP, confirmação e edição
  permanecem fora do escopo.

## 2027-01-02 — Orientação na página do ambiente

- A pessoa responsável relatou não ver as opções de criar ambiente e adicionar
  membro. Não houve regressão: as regras do banco já limitam cada usuário a um
  único ambiente e permitem convite apenas ao responsável, com até dois
  membros; a página ocultava os formulários sem explicar o motivo.
- A página passou a mostrar cartões "Criar ambiente" (sem ambiente) e
  "Adicionar membro", que exibe o convite ou informa que o ambiente já tem dois
  membros ou que somente o responsável pode convidar. Regras e autorização
  não mudaram.
- Passaram lint, `npx tsc --noEmit`, `npm run build` e 50 testes Vitest. A
  página autenticada não foi conferida visualmente.

## 2027-01-02 — Diagnóstico do retorno de convites

- A pessoa responsável relatou que links de convite sempre abriam "O link é
  inválido ou expirou". Simulações no servidor local mostraram que a página
  aceita fragmentos válidos com e sem convite; a mensagem ocorre quando o
  Supabase devolve erro (`otp_expired`: link já usado, expirado ou consumido
  por verificador de e-mail) ou quando um magic link de conta existente cai na
  raiz do site sem o identificador do convite, indicando destino de
  redirecionamento não permitido.
- A página de retorno passou a exibir a causa específica de cada caso.
  Adicionado teste das mensagens. Passaram lint, tipos, build e 51 testes
  Vitest; os casos foram conferidos no navegador com fragmentos sintéticos.
- Pendentes: verificar no painel do Supabase as URLs de redirecionamento
  permitidas e a URL do site, e repetir o convite real.

## 2027-01-02 — URLs para a Vercel

- A pessoa responsável publicou a aplicação em
  `https://our-future-hazel.vercel.app`. Documentada em `AUTHENTICATION.md` a
  configuração do Supabase com Site URL de produção e Redirect URLs de
  produção e de `localhost`, além das variáveis por ambiente na Vercel. Nenhum
  código foi alterado; a configuração do painel não foi verificada por este
  registro.

## 2027-01-02 — Chave publishable na Vercel

- A Vercel recusou salvar a chave `sb_publishable_` com prefixo
  `NEXT_PUBLIC_`. O `next.config.ts` passou a expor no build
  `NEXT_PUBLIC_SUPABASE_ANON_KEY` a partir dela ou de
  `SUPABASE_PUBLISHABLE_KEY`, sem alterar o `.env.local`. A chave é pública
  por definição; a chave administrativa continua só no servidor.
- Simulado o ambiente da Vercel (variável pública vazia e chave apenas em
  `SUPABASE_PUBLISHABLE_KEY`): build concluído, proxy redirecionou rota privada
  ao login e o login no navegador alcançou o Supabase, que recusou credenciais
  sintéticas. Passaram lint, tipos, build normal e 51 testes Vitest. O deploy
  na Vercel não foi executado nem verificado por este registro.

## 2027-01-02 — Variáveis públicas sem prefixo na Vercel

- A Vercel também bloqueou as demais variáveis `NEXT_PUBLIC_*`. O
  `next.config.ts` passou a expor no build `NEXT_PUBLIC_SUPABASE_URL`,
  `NEXT_PUBLIC_SUPABASE_ANON_KEY` e `NEXT_PUBLIC_SITE_URL` a partir de
  `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` e `SITE_URL`, mantendo prioridade
  para os nomes `NEXT_PUBLIC_*` usados no `.env.local`.
- Correção do registro anterior: aquela simulação não comprovou o fallback,
  porque atribuir `''` no PowerShell remove a variável e o Next carregou o
  `.env.local`. Nesta validação, o build foi feito com o `.env.local`
  temporariamente afastado (e restaurado): o código compilado recebeu URL e
  chave do Supabase e a URL HTTPS do site; o proxy redirecionou rota privada ao
  login e o login alcançou o Supabase, que recusou credenciais sintéticas.
- Passaram lint, tipos, build normal e 51 testes Vitest. O deploy na Vercel não
  foi executado nem verificado por este registro.

## 2027-01-02 — Progressive Web App

- Criado manifesto PWA com abertura no dashboard, modo standalone, idioma,
  tema verde, atalhos e ícones para Android, iOS e desktop.
- Adicionados service worker limitado a recursos estáticos e registro somente em
  produção. Páginas HTML, chamadas Supabase, respostas autenticadas e dados
  financeiros nunca são armazenadas offline.
- Adicionado botão "Instalar aplicativo" quando o navegador disponibiliza o
  evento nativo de instalação; sua ausência em plataformas que não suportam o
  evento não impede o uso da aplicação.
- Acrescentado smoke test do manifesto, service worker e ícones. Instalação real
  depende de deploy HTTPS e deve ser validada no navegador de cada plataforma.
