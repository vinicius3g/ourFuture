# Orientações para agentes

## Contexto

O Our Future é uma aplicação privada de planejamento financeiro e organização
para um casal. Antes de alterar o projeto, consulte [docs/README.md](docs/README.md)
e os documentos relevantes à tarefa.

## Fluxo de trabalho

- Siga a ordem das sprints em [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md) e o
  escopo do [roadmap](docs/ROADMAP.md); não antecipe módulos futuros sem necessidade.
- Confira o estado real do código antes de assumir que uma etapa foi concluída.
  Marque itens como concluídos somente após implementá-los e validá-los.
- Respeite as decisões de [arquitetura](docs/ARCHITECTURE.md), os requisitos do
  [produto](docs/PRD.md) e a modelagem e segurança em [banco de dados](docs/DATABASE.md).
- Dados individuais e compartilhados exigem isolamento no banco, com RLS e testes
  de autorização; esconder elementos na interface não substitui autorização.
- Registre vulnerabilidades e ajustes de segurança no arquivo local ignorado
  `SECURITY-AUDIT.local.md`, detalhando risco, medidas, validações e pendências;
  não o adicione ao Git nem inclua segredos ou dados reais.
- Não registre segredos, dados financeiros reais ou credenciais. Não exponha
  chaves administrativas no cliente nem registre arquivos de ambiente privados.
- Documente decisões, alterações, validações e bloqueios em
  [docs/CHANGELOG.md](docs/CHANGELOG.md). Não declare testes não executados.
- Atualize a documentação pertinente e preserve alterações preexistentes.
- Antes de criar serviços externos, incorrer em custos, implantar ou alterar dados
  de produção, confirme a ação com a pessoa responsável.

## Qualidade

- Use TypeScript e as convenções de [desenvolvimento](docs/DEVELOPMENT.md).
- Prefira mudanças pequenas, valide dados e apresente erros explicitamente.
- Execute os testes e verificações relevantes para cada alteração; informe os
  que não puderem ser executados.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
