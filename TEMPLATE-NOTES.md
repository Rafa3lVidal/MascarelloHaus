# TEMPLATE-NOTES.md — Guia de Reaproveitamento para Novos Clientes

Este documento mapeia **tudo o que é específico do cliente atual (Mascârello Haus Advocacia)** e precisa ser substituído ao utilizar este projeto como base/template para futuros sites institucionais + painel administrativo + conformidade LGPD.

> **Importante:** Nenhuma refatoração arquitetural foi feita nesta etapa; este é um inventário exato de arquivos e pontos de troca.

---

## 1. Identidade, Marca, Contatos e Dados Legais

| Item específico do cliente | Onde está no código |
|---|---|
| Razão social, nome fantasia, CNPJ, OAB, endereço, foro, domínio, e-mails, telefone, WhatsApp, DPO titular/substituto, prazos de retenção e versões dos documentos | [src/config/legal.ts](src/config/legal.ts) |
| Configurações padrão do painel (nome do site, tagline, redes sociais, textos da Home) | [src/pages/admin/AdminDashboard.tsx](src/pages/admin/AdminDashboard.tsx) (`DEFAULT_SITE_SETTINGS`) |
| Inventário de cookies e armazenamentos locais | [src/config/cookies.ts](src/config/cookies.ts) |
| Templates padrão de Aviso de Privacidade, Termos de Uso, Banner de Cookies, ROPA, RIPD, LIA e Operadores | [src/lib/lgpdConfig.ts](src/lib/lgpdConfig.ts) |
| Versão do sistema exibida no rodapé e painel | [src/config/version.ts](src/config/version.ts) e [package.json](package.json) |
| Créditos da desenvolvedora (ApexCode) | [src/config/legal.ts](src/config/legal.ts), [src/components/Footer.tsx](src/components/Footer.tsx), [src/pages/admin/AdminLogin.tsx](src/pages/admin/AdminLogin.tsx) |

---

## 2. Cores, Tipografia e Identidade Visual

| Item visual | Onde está no código |
|---|---|
| Paleta de cores principal (`#0d3732`, `#cbab7a`, `#07211e`, `#f5f7f8`, `#e7decf`), fontes (`STIX Two Text` e `Poppins`) | [src/styles/global.css](src/styles/global.css) (`:root`) |
| Imports de fontes locais (`@fontsource/poppins`, `@fontsource/stix-two-text`) | [src/main.tsx](src/main.tsx) |
| Tema do painel administrativo | [src/pages/admin/admin-dashboard.css](src/pages/admin/admin-dashboard.css) |
| Logos, banners, fotos da equipe/escritório e favicons | `public/assets/` (`logo2025.png`, `logo2025branca.png`, `banner1.jpg`, `banner2.jpg`, `hero-slide-*.png`, `mira-perfil.jpg`, `favicon.png`, `apple-touch-icon.png`, `icon-192.png`, `icon-512.png`) |
| Manifesto PWA e `theme-color` | [public/site.webmanifest](public/site.webmanifest) e [index.html](index.html) |

---

## 3. Domínio, SEO, Redirecionamentos e Segurança de Origem

| Item de domínio / SEO | Onde está no código |
|---|---|
| Domínio canônico, redirecionamento `www -> não-www`, redirecionamentos legados (`/novosite/*`), cabeçalhos CSP e crons | [vercel.json](vercel.json) |
| Metadados base (`<title>`, `description`, `og:*`, `canonical`, preload LCP) | [index.html](index.html) |
| `BASE_URL`, `SITE_NAME`, dados estruturados `LegalService`/`Organization` (JSON-LD), coordenadas geográficas (`geo.*`) | [src/components/SEO.tsx](src/components/SEO.tsx) |
| Lista branca de domínios autorizados (proteção anti-clonagem) | [src/components/SiteSecurityGuard.tsx](src/components/SiteSecurityGuard.tsx) (`ALLOWED_HOST_PATTERNS`) |
| Sitemap dinâmico e estático | [api/sitemap.ts](api/sitemap.ts) e [public/sitemap.xml](public/sitemap.xml) |
| Regras de indexação e bots | [public/robots.txt](public/robots.txt), [public/ai.txt](public/ai.txt), [public/.well-known/security.txt](public/.well-known/security.txt), [public/.well-known/tdmrep.json](public/.well-known/tdmrep.json) |

---

## 4. Conteúdo Inicial, Páginas e Rotas do Setor (Advocacia)

| Item de conteúdo | Onde está no código |
|---|---|
| Rotas públicas e slugs específicos de advocacia | [src/router.tsx](src/router.tsx) |
| Textos da Home, Quem Somos, Contato (incluindo mapa Google Maps do endereço) | [src/pages/Home.tsx](src/pages/Home.tsx), [src/pages/QuemSomos.tsx](src/pages/QuemSomos.tsx), [src/pages/Contato.tsx](src/pages/Contato.tsx) |
| Áreas de atuação (dados e textos) | [src/data/practiceAreasData.ts](src/data/practiceAreasData.ts) |
| Artigos, cartilhas e e-books iniciais (fallback estático) e categorias | [src/data/postsData.ts](src/data/postsData.ts), [src/data/categoriesData.ts](src/data/categoriesData.ts) |
| PDFs e anexos públicos do cliente | `public/wp-content/uploads/` e `public/docs/` |
| Código de Conduta, Canal de Denúncias e Questionário de Conformidade | [src/pages/CodigoConduta.tsx](src/pages/CodigoConduta.tsx), [src/pages/CanalDenuncias.tsx](src/pages/CanalDenuncias.tsx), [src/pages/QuestionarioConformidade.tsx](src/pages/QuestionarioConformidade.tsx) |
| Links úteis e redes sociais do cabeçalho e rodapé | [src/components/Header.tsx](src/components/Header.tsx), [src/components/Footer.tsx](src/components/Footer.tsx) |

---

## 5. Integrações, Banco de Dados e Variáveis de Ambiente

| Item de infraestrutura | Onde está no código |
|---|---|
| Conexão com banco de dados e autenticação (trocar URL/chave fallback e configurar `.env.local` + variáveis na hospedagem) | [src/lib/supabase.ts](src/lib/supabase.ts) e [.env.example](.env.example) |
| Migrações SQL (tabelas, RLS, triggers, storage bucket `form-attachments`) | `supabase/migrations/` |
| Keep-alive diário e sitemap dinâmico | [api/keepalive.ts](api/keepalive.ts) e [api/sitemap.ts](api/sitemap.ts) |
| Prefixo de protocolos (`MH-CONT`, `MH-LGPD`, `MH-DEN`, `MH-CONF`) | [src/lib/formSecurity.ts](src/lib/formSecurity.ts) (`generateProtocol`) e função SQL `consult_protocol_status` |

---

## 6. Checklist Rápido para Clonar este Projeto para um Novo Cliente

1. Criar novo repositório e novo projeto de banco de dados; aplicar todas as migrações em `supabase/migrations/`.
2. Configurar variáveis de ambiente (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_SITE_URL`, `CRON_SECRET`, `VITE_TURNSTILE_SITE_KEY`).
3. Atualizar `src/config/legal.ts`, `src/styles/global.css`, `index.html`, `public/site.webmanifest` e trocar imagens em `public/assets/`.
4. Atualizar `vercel.json`, `src/components/SEO.tsx`, `src/components/SiteSecurityGuard.tsx`, `api/sitemap.ts`, `public/sitemap.xml` e `public/robots.txt` com o novo domínio.
5. Substituir dados de `src/data/*` e páginas institucionais; remover `public/wp-content/uploads/` legado se não aplicável.
6. Rodar `npm run build`, `npm test` e `npm run test:e2e`.
