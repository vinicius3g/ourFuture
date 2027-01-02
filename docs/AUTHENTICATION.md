# Autenticação e ambiente

## Situação

O código da Sprint 1 foi testado localmente e a migration inicial foi aplicada
ao projeto Supabase de testes autorizado. Foram verificados o histórico,
as configurações de RLS e permissões e o bloqueio de leitura anônima. Login,
logout e acesso autenticado foram testados com usuários sintéticos; os fluxos
de convite e recuperação por e-mail ainda precisam ser validados no Supabase.
Não utilize a aplicação com dados reais antes de concluir essas validações.

## Configuração local

Em `.env.local`, configure `NEXT_PUBLIC_SUPABASE_URL` e
`NEXT_PUBLIC_SUPABASE_ANON_KEY`. Para o envio de convites, configure também
`NEXT_PUBLIC_SITE_URL` com a origem da aplicação (por exemplo,
`http://localhost:3000`) e `SUPABASE_SERVICE_ROLE_KEY` com a chave administrativa.
Em produção, a origem deve usar HTTPS.

A chave administrativa é usada apenas no servidor. Nunca a compartilhe no chat,
no navegador ou no repositório, e configure-a como segredo no ambiente de deploy.
Reinicie o servidor local depois de alterar as variáveis.

## Migrations

A migration versionada está em
[`supabase/migrations/20261224150000_households.sql`](../supabase/migrations/20261224150000_households.sql).
Ela cria os ambientes, membros, convites, políticas RLS e funções de acesso.
Os testes locais usam PostgreSQL via PGlite e simulam os usuários e papéis
do Supabase; eles não substituem testes no projeto Supabase real. A migration
já foi aplicada ao projeto de testes; as instruções abaixo são para outros
ambientes ou futuras migrations.

Antes de aplicá-la, confirme o projeto de desenvolvimento e verifique se já
existem tabelas ou funções com os mesmos nomes. Para preservar o histórico de
migrations, use o Supabase CLI: inicialize a configuração local se necessário,
autentique-se e vincule o projeto de desenvolvimento; execute
`npx supabase db push --remote --skip-vault --dry-run`, revise a lista e só então
execute `npx supabase db push --remote --skip-vault`. Esses comandos usam o
Supabase CLI 3.8; confira a ajuda da versão instalada antes de executá-los.
Não use `db reset` em um projeto remoto e não aplique
em produção sem aprovação e backup. Autentique-se no terminal, sem compartilhar
tokens ou senhas no chat.
O arquivo de configuração local gerado pelo CLI não representa necessariamente
as configurações do projeto remoto. Não execute `supabase config push` sem
revisar todas as diferenças e obter autorização.

## Supabase Auth

Configure o projeto de desenvolvimento para exigir confirmação de e-mail,
desativar cadastro público e acesso anônimo, e não habilitar provedores de login
que permitam cadastros não autorizados. Confirme que convites administrativos
funcionam com a configuração escolhida. O primeiro usuário é convidado
administrativamente; após criar o ambiente, ele pode convidar o segundo.
Na última verificação do projeto de testes, a confirmação de e-mail estava
habilitada e o cadastro público e o acesso anônimo estavam desativados.

Em **URL Configuration**, a **Site URL** aceita um único valor e só é usada
como destino padrão; os convites e a recuperação informam o destino
explicitamente. Com a aplicação publicada na Vercel, use:

- Site URL: `https://our-future-hazel.vercel.app`
- Redirect URLs (produção): `https://our-future-hazel.vercel.app/auth/retorno`
  e `https://our-future-hazel.vercel.app/auth/retorno/**`
- Redirect URLs (desenvolvimento, mantidas): `http://localhost:3000/auth/retorno`
  e `http://localhost:3000/auth/retorno/**`

Localmente, o `.env.local` continua com os nomes `NEXT_PUBLIC_*`, incluindo
`NEXT_PUBLIC_SITE_URL=http://localhost:3000`.

A Vercel bloqueia variáveis com prefixo público que pareçam chaves. Nela, use
nomes sem o prefixo; o `next.config.ts` os expõe no build com os nomes
`NEXT_PUBLIC_*` usados pelo código:

| Vercel | Exposta como | Valor |
|---|---|---|
| `SUPABASE_URL` | `NEXT_PUBLIC_SUPABASE_URL` | URL do projeto Supabase |
| `SUPABASE_PUBLISHABLE_KEY` | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | chave `sb_publishable_` |
| `SITE_URL` | `NEXT_PUBLIC_SITE_URL` | `https://our-future-hazel.vercel.app` |
| `SUPABASE_SERVICE_ROLE_KEY` | não exposta | chave secreta, marcada como Sensitive |

Esses três valores são públicos por definição; a proteção dos dados vem do
RLS. Nunca exponha `SUPABASE_SERVICE_ROLE_KEY` dessa forma. Se existir uma
variável `NEXT_PUBLIC_*` com o mesmo papel, ela tem prioridade; remova-a da
Vercel. Os valores entram no build: após alterá-los, faça um novo deploy.

A aplicação usa os templates padrão do Supabase. O convite inicial
administrativo pode usar a URL raiz do site; os convites enviados pela
aplicação usam `/auth/retorno/<id-do-convite>` e a recuperação usa
`/auth/retorno`. Para contas já existentes, o convite usa um magic link.
Após o redirecionamento, a sessão é recebida no fragmento da URL e só é
salva nos cookies depois de uma confirmação na aplicação. O fragmento é removido
do histórico; não copie nem compartilhe a URL recebida após clicar no e-mail.

Com os templates padrão, a verificação do link acontece no Supabase antes de
abrir a aplicação. Verificadores automáticos de e-mail podem consumi-lo; nesse
caso, solicite um novo convite ou link de recuperação.

O serviço SMTP padrão do Supabase pode limitar os destinatários a integrantes
da equipe do projeto e restringir o volume de envio. Avalie um SMTP compatível
com o orçamento antes de convidar pessoas fora da equipe ou usar em produção.
Projetos Free criados a partir de 3 de junho de 2026 não podem editar templates
com o serviço de e-mail padrão; para isso é necessário SMTP próprio, Send Email
hook ou um plano compatível. Consulte as condições atuais do Supabase.

### Evolução futura: SMTP próprio

Configurar SMTP próprio quando houver um provedor adequado ao orçamento.
Depois, avaliar templates com verificação explícita na aplicação para reduzir
o consumo de links por scanners. As rotas `/auth/confirm` estão preparadas para
token hash, mas os redirecionamentos e templates devem ser adaptados e testados
antes de mudar o fluxo atual.

## Verificação antes de considerar a sprint concluída

1. Confirme o histórico da migration no ambiente de desenvolvimento.
2. Convide o primeiro usuário, defina sua senha e crie um ambiente.
3. Envie o convite ao segundo usuário e aceite-o com o e-mail confirmado.
4. Verifique login, logout e recuperação de senha.
5. Teste acesso anônimo, acesso por usuário fora do ambiente, alterações
   indevidas de membros e tentativa de adicionar um terceiro usuário.
6. Repita os testes com uma conta existente e confirme o isolamento no Supabase.

Não envie e-mails de teste nem modifique dados em produção sem autorização.
