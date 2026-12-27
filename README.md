<div align="center">
  <img
    src="./docs/assets/our-future-banner.png"
    alt="Our Future - Plan together. Build together. Grow together."
    width="100%"
  />
</div>

# Our Future

Aplicação privada de planejamento financeiro e organização da vida a dois.
O projeto está em fase inicial. A autenticação da Sprint 1 está implementada,
mas ainda precisa de configuração e validação no Supabase; os demais módulos
do MVP estão preparados localmente e o dashboard da Sprint 5 foi implementado.

## Desenvolvimento local

Requisitos: Node.js 22 ou superior e npm.

```bash
npm install
npm run dev
```

Acesse `http://localhost:3000`. Para configurar o Supabase quando houver um
projeto disponível, copie `.env.example` para `.env.local` e preencha a URL e
a chave pública. Não inclua chaves administrativas ou credenciais no código.

```bash
npm run lint
npm test
npm run build
```

Consulte [docs/AUTHENTICATION.md](docs/AUTHENTICATION.md) antes de configurar
autenticação, convites e migrations.
Consulte [docs/README.md](docs/README.md) para os requisitos, arquitetura e
ordem de implementação, e [docs/CHANGELOG.md](docs/CHANGELOG.md) para o histórico.
