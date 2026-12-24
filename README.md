# Our Future

Aplicação privada de planejamento financeiro e organização da vida a dois.
O projeto está em fase inicial; autenticação e módulos do MVP ainda não estão
implementados.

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
npm run build
```

Consulte [docs/README.md](docs/README.md) para os requisitos, arquitetura e
ordem de implementação, e [docs/CHANGELOG.md](docs/CHANGELOG.md) para o histórico.
