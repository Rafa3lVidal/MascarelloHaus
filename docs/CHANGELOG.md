# Changelog — Mascârello Haus

Todas as alterações notáveis deste projeto serão registradas neste arquivo.

O formato é baseado em [Keep a Changelog](https://keepachangelog.com/pt-BR/1.0.0/),
e este projeto adere ao [Semantic Versioning](https://semver.org/lang/pt-BR/).

---

## [2.0.1] - 2026-12-03
### Usabilidade & Experiência no Painel Administrativo
- Adicionado componente recolhível **Guia Rápido ("Como funciona esta tela?")** (`PageGuideBanner.tsx`) no topo de todas as 13 telas do painel administrativo, explicando em português simples e objetivo o papel de cada página, opção e botão — com memória por tela no navegador (`localStorage`).
- Adicionadas faixas explicativas contextuais em cada subaba de **Governança & ROPA** (ROPA, RIPD/LIA, Operadores, Retenção, Incidentes, DPO e Acessos) e **Cookies & Aceites** (Banner, Inventário e Consentimentos).

---

## [2.0.0] - 2026-12-02
### Segurança & Banco de Dados (Hardening de Produção)
- **Nova migração versionada** `supabase/migrations/20261202000000_admin_security_and_governance_hardening.sql`:
  - Corrigido bypass de RBAC em `public.is_staff()` (removido `OR auth.role() = 'authenticated'`).
  - Criadas funções RBAC granulares com `SET search_path = public`: `is_admin()`, `is_dpo_or_admin()`, `is_editor_or_admin()`, `is_staff()`.
  - Corrigida recursão de RLS em `public.profiles` e bloqueado auto-escalonamento de `role`.
  - Endurecida `public.handle_new_user()` (search_path fixo e bloqueio de `role` via metadata).
  - Revogado `EXECUTE` público em funções/triggers `SECURITY DEFINER` e restringido `cleanup_expired_form_attachments()` a DPO/Admin ou `service_role`.
  - Corrigido bypass de verificação por substring (IDOR) em `public.consult_protocol_status()` (exige correspondência exata de e-mail ou telefone normalizado).
  - Restringida leitura pública de `public.site_settings` exclusivamente às chaves públicas whitelisted, isolando incidentes de segurança na chave privada `lgpd_incidents` e removendo a exposição pública de `lgpd_public_protocols`.
  - Restaurados bloqueio de path traversal (`..`), whitelist de pastas e RBAC granular no bucket privado `form-attachments`.
  - Aplicado princípio do menor privilégio nas políticas RLS de `data_subject_requests`, `whistleblower_reports`, `quiz_submissions`, `consent_records`, `contact_messages`, `legal_documents`, `legal_document_versions` e imutabilidade em `audit_log`.
- **Dependências:** Corrigidas 2 vulnerabilidades HIGH em `react-router` / `react-router-dom` via `npm audit fix` (0 vulnerabilidades remanescentes).
- **Frontend & API:**
  - Criado sanitizador HTML baseado em allowlist (`src/lib/htmlSanitizer.ts`) aplicado a Documentos Legais, Páginas, Áreas de Atuação e Central de Proteção de Dados.
  - Removido fallback inseguro de `lgpd_public_protocols` em `src/lib/formSecurity.ts`.
  - Adicionada proteção contra força bruta (lockout progressivo), validação obrigatória de perfil em `profiles`, encerramento automático de sessão por inatividade (60 min) e controle de rotas por perfil (RBAC) no painel administrativo.
  - Aplicada verificação de integridade binária (`validateFile`) nos uploads de capas e PDFs em `PostsTab`.
  - Endurecido endpoint `api/keepalive.ts` com comparação em tempo constante (`timingSafeEqual`), headers `no-store` e supressão de mensagens internas de erro.

### Governança & Privacidade (LGPD)
- Implementada nova subaba operacional **Acessos & Responsabilidades (RBAC)** em Governança LGPD com listagem real de usuários (`public.profiles`), gestão de perfis por Administradores (com proteção contra rebaixamento do último admin e auditoria) e Matriz de Responsabilidades LGPD.
- Corrigida persistência de `identity_verified` em `LgpdRequestsTab` e de `public_response`/`internal_notes` em `WhistleblowerTab`.
- Expandida anonimização de titulares (Art. 18, IV/VI) para incluir `quiz_submissions` e substituído `window.confirm` por `ConfirmModal`.
- Adicionada revogação operacional de consentimentos (Art. 18, IX) com filtro de status em `CookiesAndConsentTab`.
- Adicionado modal de pré-visualização de versões históricas em `LegalDocumentsTab` e seleção da Tríade CID em Incidentes (Art. 48 / Res. ANPD nº 15/2024).
- Corrigido falso positivo no índice de prontidão LGPD quando o DPO Substituto contém placeholder `[PREENCHER]`.

### Autenticação de Dois Fatores (2FA)
- Removida temporariamente a interface e configurações de 2FA do login, barra lateral, visão geral, configurações de conta e aba de auditoria/segurança, preservando a estrutura de banco (`profiles.mfa_enabled`) e flags para reativação futura segura.

### Interface, Responsividade & Arquitetura
- Removido componente morto duplicado `SiteContentTab.tsx`.
- Aprimorada responsividade mobile/tablet (`320px` a `960px`) em `admin-dashboard.css`, eliminando rolagem horizontal, ajustando tooltips `FieldHelp`, modais, tabelas e filtros.
- Adicionados tooltips explicativos (`FieldHelp`) em formulários de Configurações, Posts, Páginas e Denúncias.
- Centralizada versão do sistema em `src/config/version.ts` (`v2.0.0`) e exibida no rodapé público, tela de login e painel administrativo.

---

## [0.3.0] - 2026-10-22
### Concluído
- **Fase 1 (Inventário e Snapshot):**
  - Crawl e extração via REST API de 19 páginas institucionais e 11 publicações.
  - Download das 237 mídias originais sem compressão (PNG, JPG, PDF, SVG, WOFF2).
  - Catalogação dos 4 formulários (Contato, LGPD Art. 18, Canal de Denúncias, Quiz Corporativo).
  - Geração do baseline de 124 capturas de tela nos 4 breakpoints (375px, 768px, 1280px e 1920px).
- **Fase 2 (Arquitetura e Scaffold):**
  - Configuração do projeto Vite + React + TypeScript + React Router.
  - Configuração de `vercel.json` com redirects 301 para caminhos legados (`/novosite/*`) e headers de segurança OWASP.
- **Fase 3 (Banco de Dados Supabase):**
  - Criação e aplicação da migração `20261022000000_initial_schema.sql` com 22 tabelas, RLS 100% ativo e triggers de auditoria.
  - Configuração dos Buckets `public-media` e `private-attachments`.
  - Execução do script de importação idempotente migrando páginas, posts, categorias e metadados SEO para o Supabase.
- **Fase 4 (Frontend Público):**
  - Implementação do Header responsivo, Footer institucional, Botão flutuante de WhatsApp e Banner de Cookies LGPD.
  - Implementação das páginas: Home, Quem Somos, Áreas de Atuação (listagem e dinâmica), Artigos e Publicações, Leitura de Post Individual, Contato, Central de Proteção de Dados, Questionário de Conformidade, Código de Conduta e Canal de Denúncias.
  - Bateria de testes de rotas locais aprovada (12/12 rotas com 200 OK e títulos exatos).

## [0.1.0] - 2026-10-22
### Adicionado
- Inicialização do repositório Git e conexão com a origem remota.
- Configuração do `.gitignore` seguro e `.env.example`.
- Criação da pasta de documentação `docs/` com os 13 arquivos obrigatórios de especificação, arquitetura, segurança e conformidade LGPD.
- Criação e estruturação de `docs/PLANO.md` para aprovação antes do início da Fase 1.
