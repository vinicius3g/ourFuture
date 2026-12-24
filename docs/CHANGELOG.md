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
