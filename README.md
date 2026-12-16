# Gerações

PWA em Next.js, TypeScript e Tailwind para gestão de gerações, células e discípulos no modelo G12.

## O que está incluído

- Login, recuperação de senha, convite e aprovação de novos acessos.
- Perfis: administrador, líder de geração, líder de célula e discípulo.
- Cadastros de gerações, células e discípulos com fotos, limites e contadores.
- Escada de liderança autorreferenciada, árvore expansível e prevenção de ciclos.
- Situações, nível de participação, trilho configurável e observações restritas.
- Painel com totais, progresso e aniversariantes do mês.
- Tema claro/escuro/sistema, navegação inferior no celular e lateral no desktop.
- Manifesto, ícone e service worker para instalação como aplicativo.
- Consentimento LGPD, consentimento de responsável para menores, correção e exclusão.

## Rodando localmente

```bash
npm install
npm run dev
```

Abra `http://localhost:3000`. Sem variáveis do Supabase, o aplicativo entra em modo de demonstração com dados fictícios persistidos no navegador.

No modo demonstração, o seletor **Ver como** no menu lateral (e em **Mais** no celular) troca entre administrador, líder de geração, líder de célula e discípulo para conferir o que cada perfil enxerga. Sair limpa os dados fictícios e o aplicativo volta ao estado inicial.

## Conectando o Supabase

1. Crie um projeto no Supabase.
2. Copie `.env.example` para `.env.local` e preencha:

```env
NEXT_PUBLIC_SUPABASE_URL=https://SEU-PROJETO.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=SUA-CHAVE-PUBLICA
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

3. Execute as migrações em `supabase/migrations/` na ordem do nome do arquivo, pelo SQL Editor ou `supabase db push`.
4. Crie o primeiro usuário pelo painel do Supabase e aprove manualmente o perfil (`profiles.approval_status = 'aprovado'`, `role = 'admin'`).
5. Faça deploy como aplicativo Next.js. O bucket `fotos` é privado e as imagens são servidas por URLs assinadas.

As políticas de Row Level Security estão no banco, não apenas na interface. As funções de escopo usam `security definer` com `search_path` fixo; não exponha `service_role` no navegador.

## Comandos

```bash
npm run dev
npm run build
npm run lint
npm run typecheck
npm test
```

## Estrutura

- `src/app`: rotas públicas e telas autenticadas.
- `src/components`: navegação, formulários, modal, tema e provedor de dados.
- `src/lib`: dados de demonstração, regras de liderança, ações Supabase e utilitários.
- `supabase/migrations`: modelo, RLS, triggers, Storage e aceite de convites.
- `docs/arquitetura.md`: modelagem, mapa de telas e direção visual.
