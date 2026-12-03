import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { SEO } from '../../components/SEO';
import { supabase } from '../../lib/supabase';
import {
  LayoutDashboard,
  FileText,
  Edit,
  Sliders,
  ShieldAlert,
  AlertTriangle,
  MessageSquare,
  ClipboardCheck,
  Clock,
  LogOut,
  ExternalLink,
  RefreshCw,
  Check,
  AlertCircle,
  Menu,
  X,
  Shield,
  Cookie,
  Database,
  Scale,
  Search,
  ArrowRight,
  Settings,
  PanelLeftClose,
  PanelLeftOpen,
  ChevronDown,
  KeyRound,
  Building2,
  Globe,
} from 'lucide-react';
import {
  CookieBannerConfig,
  DEFAULT_COOKIE_BANNER_CONFIG,
  DEFAULT_LEGAL_DOCUMENTS_CONFIG,
  DEFAULT_LGPD_GOVERNANCE_CONFIG,
  LegalDocumentsConfig,
  LgpdGovernanceConfig,
} from '../../lib/lgpdConfig';
import { APP_VERSION } from '../../config/version';
import {
  AuditLogRecord,
  CategoryRecord,
  ConsentRecord,
  ContactMessageRecord,
  DashboardTab,
  LgpdRequestRecord,
  PageRecord,
  PostRecord,
  PracticeAreaRecord,
  QuizSubmissionRecord,
  ROLE_LABELS,
  SiteSettingsState,
  UserProfile,
  UserRole,
  WhistleblowerRecord,
} from './types';
import { OverviewTab } from './components/OverviewTab';
import { PostsTab } from './components/PostsTab';
import { PagesAndAreasTab } from './components/PagesAndAreasTab';
import { LgpdRequestsTab } from './components/LgpdRequestsTab';
import { WhistleblowerTab } from './components/WhistleblowerTab';
import { MessagesTab } from './components/MessagesTab';
import { QuizzesTab } from './components/QuizzesTab';
import { SettingsTab, SettingsSectionKey } from './components/SettingsTab';
import { AuditAndSecurityTab } from './components/AuditAndSecurityTab';
import { CookiesAndConsentTab } from './components/CookiesAndConsentTab';
import { GovernanceAndRopaTab } from './components/GovernanceAndRopaTab';
import { LegalDocumentsTab } from './components/LegalDocumentsTab';
import { PageGuideBanner } from './components/PageGuideBanner';
import { PAGE_GUIDES } from './pageGuides';
import './admin-dashboard.css';

const DEFAULT_SITE_SETTINGS: SiteSettingsState = {
  site_name: 'Mascârello Haus Advocacia',
  tagline: 'Soluções Jurídicas Estratégicas',
  whatsapp: '+5549988220982',
  contact_email: 'contato@mascarellohaus.adv.br',
  dpo_email: 'privacidade@mascarellohaus.adv.br',
  address:
    'Esquina com a - Rua Coronel Alberto Schmidt, n.º 10, Edifício Laura, 1.º Andar, Sala 5, R. Brasil - Centro, Videira - SC, 89560-198',
  instagram_url: 'https://www.instagram.com/mascarellohausadvocacia',
  linkedin_url: 'https://www.linkedin.com/company/mascarello-haus-advocacia/',
  youtube_url: 'https://www.youtube.com/@mascarellohausadvocacia',
  facebook_url: 'https://www.facebook.com/mascarellohausadvocacia/',
  banner_title: 'Direito Empresarial, Civil, Trabalho e Previdenciário',
  banner_subtitle:
    'Assessoria jurídica especializada para empresas e pessoas físicas com foco em conformidade, segurança da informação e governança corporativa.',
  assessoria_title: 'Como funciona a assessoria empresarial?',
  assessoria_subtitle:
    'Apoiamos sua empresa em cada etapa com segurança jurídica preventiva, estratégica e contenciosa.',
};

const INACTIVITY_TIMEOUT_MS = 60 * 60 * 1000; // 60 minutos

const ALLOWED_TABS_BY_ROLE: Record<UserRole, DashboardTab[]> = {
  admin: [
    'overview',
    'posts',
    'pages',
    'content',
    'settings',
    'lgpd',
    'cookies',
    'governance',
    'legal_docs',
    'messages',
    'denuncias',
    'quizzes',
    'audit',
  ],
  dpo: [
    'overview',
    'lgpd',
    'cookies',
    'governance',
    'legal_docs',
    'denuncias',
    'quizzes',
    'messages',
    'settings',
    'audit',
  ],
  editor: ['overview', 'posts', 'pages', 'content', 'messages', 'settings'],
};

const TAB_HEADER_INFO: Record<DashboardTab, { title: string; subtitle: string }> = {
  overview: {
    title: 'Visão Geral & Indicadores de Produção',
    subtitle: 'Resumo executivo de publicações, prazos legais da LGPD, ouvidoria e atendimentos.',
  },
  posts: {
    title: 'Gestão de Artigos, Cartilhas e E-books',
    subtitle: 'Publique materiais, envie capas ou PDFs com validação de integridade e configure metadados de SEO.',
  },
  pages: {
    title: 'Gestão de Páginas Institucionais e Áreas de Atuação',
    subtitle: 'Edite conteúdos institucionais, status de publicação e textos das áreas jurídicas.',
  },
  content: {
    title: 'Configurações do Site & Textos da Home',
    subtitle: 'Configure informações institucionais, canais de contato, redes sociais e chamadas da página inicial.',
  },
  settings: {
    title: 'Configurações Gerais, Conta & Sistema',
    subtitle: 'Gerencie identidade institucional, textos do portal, segurança da conta, backup e suporte técnico.',
  },
  lgpd: {
    title: 'Central LGPD — Requisições de Titulares (Art. 18)',
    subtitle: 'Acompanhe prazos legais de 15 dias, valide identidades, exporte portabilidade e registre pareceres do DPO.',
  },
  cookies: {
    title: 'Banner de Cookies, Inventário & Consentimentos',
    subtitle: 'Configure o aviso de cookies ao vivo, categorias, tabela de transparência e registros de aceite.',
  },
  governance: {
    title: 'Governança LGPD, ROPA, Incidentes & Acessos',
    subtitle: 'Gerencie operações de tratamento (Art. 37), RIPD/LIA, operadores, retenção, incidentes (Art. 48) e responsabilidades.',
  },
  legal_docs: {
    title: 'Aviso de Privacidade & Termos de Uso',
    subtitle: 'Edite, versione e publique com sanitização segura os documentos exibidos na Central de Proteção de Dados.',
  },
  denuncias: {
    title: 'Canal de Denúncias & Ouvidoria Segura',
    subtitle: 'Triagem e apuração sigilosa de relatos recebidos com retorno seguro via protocolo.',
  },
  quizzes: {
    title: 'Avaliações de Conformidade LGPD de Fornecedores',
    subtitle: 'Consulte índices de maturidade, evidências anexadas com acesso protegido e exporte relatórios.',
  },
  messages: {
    title: 'Caixa de Entrada — Mensagens de Contato',
    subtitle: 'Gerencie contatos comerciais e dúvidas jurídicas recebidas pelo site.',
  },
  audit: {
    title: 'Auditoria, Consentimentos LGPD & Segurança',
    subtitle: 'Trilha imutável de auditoria, prova de consentimentos e configurações de segurança da conta.',
  },
};

export const AdminDashboard: React.FC = () => {
  const [activeTab, setActiveTab] = useState<DashboardTab>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [settingsSection, setSettingsSection] = useState<SettingsSectionKey>('general');

  const [currentUser, setCurrentUser] = useState<any>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [staffProfiles, setStaffProfiles] = useState<UserProfile[]>([]);

  const [posts, setPosts] = useState<PostRecord[]>([]);
  const [categories, setCategories] = useState<CategoryRecord[]>([]);
  const [pages, setPages] = useState<PageRecord[]>([]);
  const [practiceAreas, setPracticeAreas] = useState<PracticeAreaRecord[]>([]);
  const [messages, setMessages] = useState<ContactMessageRecord[]>([]);
  const [lgpdRequests, setLgpdRequests] = useState<LgpdRequestRecord[]>([]);
  const [whistleblowers, setWhistleblowers] = useState<WhistleblowerRecord[]>([]);
  const [quizSubmissions, setQuizSubmissions] = useState<QuizSubmissionRecord[]>([]);
  const [consentRecords, setConsentRecords] = useState<ConsentRecord[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogRecord[]>([]);
  const [siteSettings, setSiteSettings] = useState<SiteSettingsState>(DEFAULT_SITE_SETTINGS);
  const [cookieConfig, setCookieConfig] = useState<CookieBannerConfig>(DEFAULT_COOKIE_BANNER_CONFIG);
  const [governanceConfig, setGovernanceConfig] = useState<LgpdGovernanceConfig>(DEFAULT_LGPD_GOVERNANCE_CONFIG);
  const [legalDocsConfig, setLegalDocsConfig] = useState<LegalDocumentsConfig>(DEFAULT_LEGAL_DOCUMENTS_CONFIG);

  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<Date | null>(null);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [cmdQuery, setCmdQuery] = useState('');
  const [partialNotice, setPartialNotice] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [newPostTrigger, setNewPostTrigger] = useState(0);

  const navigate = useNavigate();

  const showToast = useCallback((type: 'success' | 'error', message: string) => {
    setFeedback({ type, message });
    window.setTimeout(() => setFeedback(null), 4500);
  }, []);

  const logAdminAction = useCallback(
    async (action: string, tableName: string, recordId: string, oldData?: any, newData?: any) => {
      try {
        await supabase.from('audit_log').insert({
          user_id: currentUser?.id || null,
          user_email: currentUser?.email || null,
          action,
          table_name: tableName,
          record_id: String(recordId),
          old_data: oldData || null,
          new_data: newData || null,
        });
      } catch {
        // Best-effort client audit log; DB triggers or RLS may manage inserts independently
      }
    },
    [currentUser]
  );

  const loadAllData = useCallback(async (userId?: string, silent = false) => {
    if (!silent) setLoading(true);
    setSyncing(true);
    setPartialNotice(null);

    try {
      const results = await Promise.allSettled([
        supabase.from('posts').select('*').order('published_at', { ascending: false }),
        supabase.from('categories').select('*').order('name'),
        supabase.from('pages').select('*').order('title'),
        supabase.from('practice_areas').select('*').order('order_index'),
        supabase.from('contact_messages').select('*').order('created_at', { ascending: false }),
        supabase.from('data_subject_requests').select('*').order('created_at', { ascending: false }),
        supabase.from('whistleblower_reports').select('*').order('created_at', { ascending: false }),
        supabase.from('quiz_submissions').select('*').order('created_at', { ascending: false }),
        supabase.from('consent_records').select('*').order('created_at', { ascending: false }).limit(200),
        supabase.from('audit_log').select('*').order('created_at', { ascending: false }).limit(150),
        supabase.from('site_settings').select('*'),
        userId
          ? supabase.from('profiles').select('*').eq('id', userId).maybeSingle()
          : Promise.resolve({ data: null, error: null }),
        supabase.from('profiles').select('*').order('created_at', { ascending: true }),
      ]);

      const restrictedModules: string[] = [];
      const extract = (idx: number, label: string) => {
        const res = results[idx];
        if (res.status === 'fulfilled' && !res.value.error) {
          return res.value.data;
        }
        if (res.status === 'fulfilled' && res.value.error) {
          console.warn(`Aviso ao carregar ${label}:`, res.value.error.message);
          restrictedModules.push(label);
        }
        return null;
      };

      const postsData = extract(0, 'Publicações');
      if (postsData) setPosts(postsData as PostRecord[]);

      const catsData = extract(1, 'Categorias');
      if (catsData) setCategories(catsData as CategoryRecord[]);

      const pagesData = extract(2, 'Páginas');
      if (pagesData) setPages(pagesData as PageRecord[]);

      const areasData = extract(3, 'Áreas de Atuação');
      if (areasData) setPracticeAreas(areasData as PracticeAreaRecord[]);

      const msgData = extract(4, 'Mensagens');
      if (msgData) setMessages(msgData as ContactMessageRecord[]);

      const lgpdData = extract(5, 'Central LGPD');
      if (lgpdData) setLgpdRequests(lgpdData as LgpdRequestRecord[]);

      const wbData = extract(6, 'Canal de Denúncias');
      if (wbData) setWhistleblowers(wbData as WhistleblowerRecord[]);

      const quizData = extract(7, 'Conformidade');
      if (quizData) setQuizSubmissions(quizData as QuizSubmissionRecord[]);

      const consentData = extract(8, 'Consentimentos');
      if (consentData) setConsentRecords(consentData as ConsentRecord[]);

      const auditData = extract(9, 'Auditoria');
      if (auditData) setAuditLogs(auditData as AuditLogRecord[]);

      const settingsData = extract(10, 'Configurações');
      if (Array.isArray(settingsData)) {
        const general = settingsData.find((s: any) => s.key === 'general')?.value_json || {};
        const home = settingsData.find((s: any) => s.key === 'home_content')?.value_json || {};
        const lgpdCookies = settingsData.find((s: any) => s.key === 'lgpd_cookies')?.value_json;
        const lgpdGovernance = settingsData.find((s: any) => s.key === 'lgpd_governance')?.value_json;
        const lgpdIncidents = settingsData.find((s: any) => s.key === 'lgpd_incidents')?.value_json;
        const legalDocs = settingsData.find((s: any) => s.key === 'legal_documents_config')?.value_json;

        setSiteSettings((prev) => ({ ...prev, ...general, ...home }));
        if (lgpdCookies && typeof lgpdCookies === 'object') {
          setCookieConfig({ ...DEFAULT_COOKIE_BANNER_CONFIG, ...lgpdCookies });
        }
        const mergedIncidents = Array.isArray(lgpdIncidents?.incidents)
          ? lgpdIncidents.incidents
          : Array.isArray(lgpdGovernance?.incidents)
            ? lgpdGovernance.incidents
            : DEFAULT_LGPD_GOVERNANCE_CONFIG.incidents;

        if (lgpdGovernance && typeof lgpdGovernance === 'object') {
          setGovernanceConfig({
            ...DEFAULT_LGPD_GOVERNANCE_CONFIG,
            ...lgpdGovernance,
            incidents: mergedIncidents,
          });
        } else if (Array.isArray(lgpdIncidents?.incidents)) {
          setGovernanceConfig((prev) => ({ ...prev, incidents: mergedIncidents }));
        }
        if (legalDocs && typeof legalDocs === 'object') {
          setLegalDocsConfig({
            privacyPolicy: { ...DEFAULT_LEGAL_DOCUMENTS_CONFIG.privacyPolicy, ...(legalDocs.privacyPolicy || {}) },
            termsOfUse: { ...DEFAULT_LEGAL_DOCUMENTS_CONFIG.termsOfUse, ...(legalDocs.termsOfUse || {}) },
            versionHistory: Array.isArray(legalDocs.versionHistory)
              ? legalDocs.versionHistory
              : DEFAULT_LEGAL_DOCUMENTS_CONFIG.versionHistory,
          });
        }
      }

      const profileRes = results[11];
      if (profileRes.status === 'fulfilled' && profileRes.value && !profileRes.value.error && profileRes.value.data) {
        const loadedProfile = profileRes.value.data as UserProfile;
        if (!['admin', 'dpo', 'editor'].includes(loadedProfile.role)) {
          await supabase.auth.signOut();
          navigate('/admin?motivo=nao_autorizado');
          return;
        }
        setProfile(loadedProfile);
      } else if (userId) {
        await supabase.auth.signOut();
        navigate('/admin?motivo=nao_autorizado');
        return;
      }

      const allProfilesRes = results[12];
      if (
        allProfilesRes.status === 'fulfilled' &&
        allProfilesRes.value &&
        !allProfilesRes.value.error &&
        Array.isArray(allProfilesRes.value.data)
      ) {
        setStaffProfiles(allProfilesRes.value.data as UserProfile[]);
      }

      if (restrictedModules.length > 0 && restrictedModules.length <= 3) {
        setPartialNotice(
          `Alguns módulos não estão habilitados para o seu perfil de acesso: ${restrictedModules.join(', ')}.`
        );
      }

      setLastSyncedAt(new Date());
    } catch (err: any) {
      console.error('Erro ao carregar dados do painel:', err);
      showToast('error', 'Não foi possível sincronizar os dados do painel no momento.');
    } finally {
      setLoading(false);
      setSyncing(false);
    }
  }, [showToast]);

  useEffect(() => {
    let mounted = true;

    async function checkAuthAndLoad() {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!mounted) return;
      if (!user) {
        navigate('/admin');
        return;
      }

      setCurrentUser(user);
      await loadAllData(user.id);
    }

    checkAuthAndLoad();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_OUT' || !session?.user) {
        navigate('/admin');
      } else {
        setCurrentUser(session.user);
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [navigate, loadAllData]);

  // Encerramento automático de sessão por inatividade (60 minutos)
  useEffect(() => {
    let timeoutId: number;
    const resetTimer = () => {
      window.clearTimeout(timeoutId);
      timeoutId = window.setTimeout(async () => {
        await supabase.auth.signOut();
        navigate('/admin?motivo=inatividade');
      }, INACTIVITY_TIMEOUT_MS);
    };

    const events: (keyof WindowEventMap)[] = ['mousedown', 'keydown', 'scroll', 'touchstart'];
    events.forEach((evt) => window.addEventListener(evt, resetTimer, { passive: true }));
    resetTimer();

    return () => {
      window.clearTimeout(timeoutId);
      events.forEach((evt) => window.removeEventListener(evt, resetTimer));
    };
  }, [navigate]);

  const activeRole: UserRole = profile?.role || 'editor';
  const allowedTabs = ALLOWED_TABS_BY_ROLE[activeRole] || ALLOWED_TABS_BY_ROLE.editor;
  const canAccessTab = useCallback((tab: DashboardTab) => allowedTabs.includes(tab), [allowedTabs]);

  useEffect(() => {
    if (!loading && !canAccessTab(activeTab)) {
      setActiveTab('overview');
    }
  }, [loading, activeTab, canAccessTab]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdOpen((prev) => !prev);
      } else if (e.key === 'Escape' && cmdOpen) {
        setCmdOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [cmdOpen]);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate('/admin');
  };

  const handleSelectTab = (tab: DashboardTab) => {
    if (!canAccessTab(tab)) {
      showToast('error', 'Seu perfil de acesso não possui permissão para este módulo.');
      return;
    }
    if (tab === 'content') {
      setSettingsSection('home');
      setActiveTab('settings');
    } else {
      setActiveTab(tab);
    }
    setUserMenuOpen(false);
    setMobileMenuOpen(false);
  };

  const openSettingsSection = (sec: SettingsSectionKey) => {
    setSettingsSection(sec);
    setActiveTab('settings');
    setUserMenuOpen(false);
    setMobileMenuOpen(false);
  };

  const displayName =
    profile?.full_name?.trim() ||
    (currentUser?.email ? String(currentUser.email).split('@')[0] : 'Equipe');

  const userInitials = displayName
    .split(/[\s._-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p: string) => p[0]?.toUpperCase() || '')
    .join('') || 'MH';

  const handleQuickNewPost = () => {
    setActiveTab('posts');
    setNewPostTrigger((c) => c + 1);
    setMobileMenuOpen(false);
  };

  // Urgent / Pending Badges for Sidebar
  const openLgpdCount = lgpdRequests.filter(
    (r) => r.status !== 'concluido' && r.status !== 'rejeitado'
  ).length;
  const newDenunciasCount = whistleblowers.filter((w) => w.status === 'new').length;
  const pendingMsgCount = messages.filter((m) => (m.status || 'pendente') === 'pendente').length;

  const headerInfo = TAB_HEADER_INFO[activeTab];
  const activeGuide = PAGE_GUIDES[activeTab];

  return (
    <div className="admin-dashboard-layout">
      <SEO title="Painel de Gestão | Mascârello Haus Advocacia" noindex={true} />

      {/* Toast Feedback */}
      {feedback && (
        <div className={`admin-toast ${feedback.type}`} role="status" aria-live="polite">
          {feedback.type === 'success' ? <Check size={18} /> : <AlertCircle size={18} />}
          <span>{feedback.message}</span>
        </div>
      )}

      {/* Mobile Top Bar */}
      <div className="admin-mobile-bar no-print">
        <button
          type="button"
          className="admin-mobile-menu-btn"
          onClick={() => setMobileMenuOpen(true)}
          aria-label="Abrir menu administrativo"
        >
          <Menu size={18} /> Menu
        </button>
        <img
          src="/assets/logo2025branca.png"
          alt="Mascârello Haus"
          style={{ height: '30px', width: 'auto' }}
        />
        <button
          type="button"
          className="admin-mobile-menu-btn"
          onClick={() => loadAllData(currentUser?.id, true)}
          aria-label="Sincronizar"
        >
          <RefreshCw size={16} className={syncing ? 'spin' : ''} />
        </button>
      </div>

      {/* Overlay Mobile */}
      <div
        className={`admin-sidebar-overlay ${mobileMenuOpen ? 'open' : ''}`}
        onClick={() => setMobileMenuOpen(false)}
      />

      {/* Sidebar */}
      <aside
        className={`admin-sidebar no-print ${mobileMenuOpen ? 'open' : ''} ${sidebarCollapsed ? 'collapsed' : ''}`}
        aria-label="Menu do painel administrativo"
      >
        <div className="sidebar-brand">
          <div className="sidebar-brand-top">
            {!sidebarCollapsed ? (
              <img
                src="/assets/logo2025branca.png"
                alt="Logo Mascârello Haus"
                className="admin-sidebar-logo"
              />
            ) : (
              <div className="sidebar-logo-mini" title="Mascârello Haus Advocacia">
                MH
              </div>
            )}
            <div className="sidebar-top-actions">
              <button
                type="button"
                className="sidebar-collapse-btn"
                onClick={() => setSidebarCollapsed((c) => !c)}
                title={sidebarCollapsed ? 'Expandir menu lateral' : 'Recolher menu lateral'}
                aria-label={sidebarCollapsed ? 'Expandir menu lateral' : 'Recolher menu lateral'}
              >
                {sidebarCollapsed ? <PanelLeftOpen size={17} /> : <PanelLeftClose size={17} />}
              </button>
              <button
                type="button"
                className="sidebar-close-mobile"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Fechar menu"
              >
                <X size={20} />
              </button>
            </div>
          </div>

          {/* Account & Quick Settings Card */}
          <div className="sidebar-account-wrap">
            <div className="sidebar-account-card">
              <button
                type="button"
                className="sidebar-account-trigger"
                onClick={() => setUserMenuOpen((prev) => !prev)}
                aria-expanded={userMenuOpen}
                title={`${displayName} (${currentUser?.email || ''})`}
              >
                <span className="sidebar-avatar">{userInitials}</span>
                {!sidebarCollapsed && (
                  <>
                    <span className="sidebar-account-info">
                      <strong className="sidebar-account-name">{displayName}</strong>
                      <small className="sidebar-account-email">{currentUser?.email || 'Equipe Mascârello Haus'}</small>
                      <span className="user-role-pill">
                        <Shield size={10} />
                        {profile?.role ? ROLE_LABELS[profile.role] || profile.role : 'Equipe'}
                      </span>
                    </span>
                    <ChevronDown size={15} className={`sidebar-account-chevron ${userMenuOpen ? 'open' : ''}`} />
                  </>
                )}
              </button>

              {!sidebarCollapsed && (
                <button
                  type="button"
                  className={`sidebar-gear-btn ${activeTab === 'settings' ? 'active' : ''}`}
                  onClick={() => openSettingsSection('general')}
                  title="Abrir Configurações Gerais"
                  aria-label="Configurações"
                >
                  <Settings size={16} />
                </button>
              )}
            </div>

            {/* Quick Settings Popover Menu */}
            {userMenuOpen && !sidebarCollapsed && (
              <div className="sidebar-quick-menu" role="menu">
                <div className="sidebar-quick-menu-title">Menu Rápido & Configurações</div>
                <button type="button" onClick={() => openSettingsSection('general')}>
                  <Building2 size={14} /> Geral & Dados do Escritório
                </button>
                <button type="button" onClick={() => openSettingsSection('home')}>
                  <Globe size={14} /> Textos da Página Inicial
                </button>
                <button type="button" onClick={() => openSettingsSection('account')}>
                  <KeyRound size={14} /> Minha Conta & Senha
                </button>
                {canAccessTab('governance') && (
                  <button type="button" onClick={() => handleSelectTab('governance')}>
                    <Database size={14} /> Governança LGPD & DPO
                  </button>
                )}
                <button type="button" onClick={() => openSettingsSection('system')}>
                  <Sliders size={14} /> Sistema, Backup & Suporte
                </button>
                <div className="sidebar-quick-menu-divider" />
                <button type="button" className="danger" onClick={handleLogout}>
                  <LogOut size={14} /> Encerrar Sessão
                </button>
              </div>
            )}
          </div>
        </div>

        <nav className="sidebar-nav">
          <button
            type="button"
            className={`sidebar-nav-btn ${activeTab === 'overview' ? 'active' : ''}`}
            onClick={() => handleSelectTab('overview')}
            title="Visão Geral"
          >
            <span className="sidebar-nav-left">
              <LayoutDashboard size={17} />
              <span className="sidebar-nav-label">Visão Geral</span>
            </span>
          </button>

          {(canAccessTab('posts') || canAccessTab('pages')) && !sidebarCollapsed && (
            <span className="sidebar-section-label">Conteúdo & Site</span>
          )}

          {canAccessTab('posts') && (
            <button
              type="button"
              className={`sidebar-nav-btn ${activeTab === 'posts' ? 'active' : ''}`}
              onClick={() => handleSelectTab('posts')}
              title="Artigos & Publicações"
            >
              <span className="sidebar-nav-left">
                <FileText size={17} />
                <span className="sidebar-nav-label">Artigos & Publicações</span>
              </span>
              {!sidebarCollapsed && <span className="sidebar-count-badge">{posts.length}</span>}
            </button>
          )}

          {canAccessTab('pages') && (
            <button
              type="button"
              className={`sidebar-nav-btn ${activeTab === 'pages' ? 'active' : ''}`}
              onClick={() => handleSelectTab('pages')}
              title="Páginas & Áreas"
            >
              <span className="sidebar-nav-left">
                <Edit size={17} />
                <span className="sidebar-nav-label">Páginas & Áreas</span>
              </span>
              {!sidebarCollapsed && (
                <span className="sidebar-count-badge">{pages.length + practiceAreas.length}</span>
              )}
            </button>
          )}

          {canAccessTab('lgpd') && !sidebarCollapsed && (
            <span className="sidebar-section-label">Privacidade & LGPD</span>
          )}

          {canAccessTab('lgpd') && (
            <button
              type="button"
              className={`sidebar-nav-btn ${activeTab === 'lgpd' ? 'active' : ''}`}
              onClick={() => handleSelectTab('lgpd')}
              title="Requisições LGPD"
            >
              <span className="sidebar-nav-left">
                <ShieldAlert size={17} />
                <span className="sidebar-nav-label">Requisições LGPD</span>
              </span>
              {!sidebarCollapsed && (
                <span className={`sidebar-count-badge ${openLgpdCount > 0 ? 'alert' : ''}`}>
                  {openLgpdCount > 0 ? `${openLgpdCount} aberta(s)` : lgpdRequests.length}
                </span>
              )}
            </button>
          )}

          {canAccessTab('cookies') && (
            <button
              type="button"
              className={`sidebar-nav-btn ${activeTab === 'cookies' ? 'active' : ''}`}
              onClick={() => handleSelectTab('cookies')}
              title="Cookies & Aceites"
            >
              <span className="sidebar-nav-left">
                <Cookie size={17} />
                <span className="sidebar-nav-label">Cookies & Aceites</span>
              </span>
              {!sidebarCollapsed && <span className="sidebar-count-badge">{consentRecords.length}</span>}
            </button>
          )}

          {canAccessTab('governance') && (
            <button
              type="button"
              className={`sidebar-nav-btn ${activeTab === 'governance' ? 'active' : ''}`}
              onClick={() => handleSelectTab('governance')}
              title="Governança & ROPA"
            >
              <span className="sidebar-nav-left">
                <Database size={17} />
                <span className="sidebar-nav-label">Governança & ROPA</span>
              </span>
              {!sidebarCollapsed && (
                <span className="sidebar-count-badge">{governanceConfig.ropaRecords.length}</span>
              )}
            </button>
          )}

          {canAccessTab('legal_docs') && (
            <button
              type="button"
              className={`sidebar-nav-btn ${activeTab === 'legal_docs' ? 'active' : ''}`}
              onClick={() => handleSelectTab('legal_docs')}
              title="Privacidade & Termos"
            >
              <span className="sidebar-nav-left">
                <Scale size={17} />
                <span className="sidebar-nav-label">Privacidade & Termos</span>
              </span>
            </button>
          )}

          {!sidebarCollapsed && <span className="sidebar-section-label">Compliance & Atendimento</span>}

          {canAccessTab('denuncias') && (
            <button
              type="button"
              className={`sidebar-nav-btn ${activeTab === 'denuncias' ? 'active' : ''}`}
              onClick={() => handleSelectTab('denuncias')}
              title="Canal de Denúncias"
            >
              <span className="sidebar-nav-left">
                <AlertTriangle size={17} />
                <span className="sidebar-nav-label">Canal de Denúncias</span>
              </span>
              {!sidebarCollapsed && (
                <span className={`sidebar-count-badge ${newDenunciasCount > 0 ? 'alert' : ''}`}>
                  {newDenunciasCount > 0 ? `${newDenunciasCount} nova(s)` : whistleblowers.length}
                </span>
              )}
            </button>
          )}

          {canAccessTab('quizzes') && (
            <button
              type="button"
              className={`sidebar-nav-btn ${activeTab === 'quizzes' ? 'active' : ''}`}
              onClick={() => handleSelectTab('quizzes')}
              title="Conformidade Quiz"
            >
              <span className="sidebar-nav-left">
                <ClipboardCheck size={17} />
                <span className="sidebar-nav-label">Conformidade Quiz</span>
              </span>
              {!sidebarCollapsed && <span className="sidebar-count-badge">{quizSubmissions.length}</span>}
            </button>
          )}

          {canAccessTab('messages') && (
            <button
              type="button"
              className={`sidebar-nav-btn ${activeTab === 'messages' ? 'active' : ''}`}
              onClick={() => handleSelectTab('messages')}
              title="Mensagens"
            >
              <span className="sidebar-nav-left">
                <MessageSquare size={17} />
                <span className="sidebar-nav-label">Mensagens</span>
              </span>
              {!sidebarCollapsed && (
                <span className={`sidebar-count-badge ${pendingMsgCount > 0 ? 'alert' : ''}`}>
                  {pendingMsgCount > 0 ? `${pendingMsgCount} pendente(s)` : messages.length}
                </span>
              )}
            </button>
          )}

          {!sidebarCollapsed && <span className="sidebar-section-label">Sistema & Configurações</span>}

          <button
            type="button"
            className={`sidebar-nav-btn ${activeTab === 'settings' || activeTab === 'content' ? 'active' : ''}`}
            onClick={() => openSettingsSection('general')}
            title="Configurações"
          >
            <span className="sidebar-nav-left">
              <Settings size={17} />
              <span className="sidebar-nav-label">Configurações</span>
            </span>
          </button>

          {canAccessTab('audit') && (
            <button
              type="button"
              className={`sidebar-nav-btn ${activeTab === 'audit' ? 'active' : ''}`}
              onClick={() => handleSelectTab('audit')}
              title="Auditoria & Segurança"
            >
              <span className="sidebar-nav-left">
                <Clock size={17} />
                <span className="sidebar-nav-label">Auditoria & Segurança</span>
              </span>
            </button>
          )}
        </nav>

        <div className="sidebar-footer">
          <button type="button" className="logout-btn" onClick={handleLogout} title="Encerrar Sessão">
            <LogOut size={16} />
            {!sidebarCollapsed && <span>Encerrar Sessão</span>}
          </button>
          {!sidebarCollapsed && (
            <div className="sidebar-apex-credit">
              Desenvolvido por{' '}
              <a href="https://www.apexcode.dev.br/" target="_blank" rel="noopener noreferrer">
                ApexCode
              </a>{' '}
              · v{APP_VERSION}
            </div>
          )}
        </div>
      </aside>

      {/* Main Content */}
      <main className="admin-main-content">
        <header className="content-header no-print">
          <div>
            <h2>{headerInfo.title}</h2>
            <p className="content-header-sub">{headerInfo.subtitle}</p>
          </div>

          <div className="content-header-actions">
            {lastSyncedAt && (
              <span className="sync-time-pill tabular-nums" title="Última atualização dos dados">
                Atualizado às{' '}
                {lastSyncedAt.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
              </span>
            )}
            <button
              type="button"
              className="header-search-btn"
              onClick={() => {
                setCmdQuery('');
                setCmdOpen(true);
              }}
              title="Busca rápida no painel (Ctrl+K)"
            >
              <Search size={14} />
              <span>Busca rápida...</span>
              <kbd>Ctrl+K</kbd>
            </button>
            <button
              type="button"
              onClick={() => loadAllData(currentUser?.id, true)}
              className="btn-refresh"
              disabled={syncing}
              title="Atualizar dados do painel"
            >
              <RefreshCw size={15} className={syncing ? 'spin' : ''} />
              {syncing ? 'Sincronizando...' : 'Sincronizar'}
            </button>
            <a
              href="/"
              target="_blank"
              rel="noopener noreferrer"
              className="btn-outline-admin"
            >
              Visualizar Site <ExternalLink size={14} />
            </a>
          </div>
        </header>

        {partialNotice && (
          <div className="partial-warning-banner no-print">
            <AlertCircle size={16} />
            <span>{partialNotice}</span>
          </div>
        )}

        {!loading && activeGuide && (
          <PageGuideBanner
            pageKey={activeTab}
            title={activeGuide.title}
            summary={activeGuide.summary}
            items={activeGuide.items}
            tip={activeGuide.tip}
          />
        )}

        {loading ? (
          <div className="content-body">
            <div className="admin-loading-card">
              <RefreshCw className="spin" size={26} />
              <p>Carregando dados do painel...</p>
            </div>
          </div>
        ) : (
          <div className="content-body">
            {activeTab === 'overview' && (
              <OverviewTab
                posts={posts}
                lgpdRequests={lgpdRequests}
                whistleblowers={whistleblowers}
                messages={messages}
                quizSubmissions={quizSubmissions}
                consentRecords={consentRecords}
                auditLogsCount={auditLogs.length}
                cookieConfig={cookieConfig}
                governanceConfig={governanceConfig}
                legalDocsConfig={legalDocsConfig}
                onNavigate={handleSelectTab}
                onNewPost={handleQuickNewPost}
              />
            )}

            {activeTab === 'posts' && canAccessTab('posts') && (
              <PostsTab
                posts={posts}
                categories={categories}
                openNewTrigger={newPostTrigger}
                onShowToast={showToast}
                onRefresh={() => loadAllData(currentUser?.id, true)}
                onAudit={logAdminAction}
              />
            )}

            {activeTab === 'pages' && canAccessTab('pages') && (
              <PagesAndAreasTab
                pages={pages}
                practiceAreas={practiceAreas}
                onShowToast={showToast}
                onRefresh={() => loadAllData(currentUser?.id, true)}
                onAudit={logAdminAction}
              />
            )}

            {(activeTab === 'settings' || activeTab === 'content') && (
              <SettingsTab
                initialSection={activeTab === 'content' ? 'home' : settingsSection}
                siteSettings={siteSettings}
                profile={profile}
                userEmail={currentUser?.email || ''}
                currentUserId={currentUser?.id}
                onChange={setSiteSettings}
                onNavigateTab={handleSelectTab}
                onShowToast={showToast}
                onRefresh={() => loadAllData(currentUser?.id, true)}
                onAudit={logAdminAction}
              />
            )}

            {activeTab === 'lgpd' && canAccessTab('lgpd') && (
              <LgpdRequestsTab
                requests={lgpdRequests}
                messages={messages}
                quizSubmissions={quizSubmissions}
                whistleblowers={whistleblowers}
                consentRecords={consentRecords}
                governanceConfig={governanceConfig}
                currentUserId={currentUser?.id}
                onShowToast={showToast}
                onRefresh={() => loadAllData(currentUser?.id, true)}
                onAudit={logAdminAction}
              />
            )}

            {activeTab === 'cookies' && canAccessTab('cookies') && (
              <CookiesAndConsentTab
                config={cookieConfig}
                consentRecords={consentRecords}
                currentUserId={currentUser?.id}
                onChange={setCookieConfig}
                onShowToast={showToast}
                onRefresh={() => loadAllData(currentUser?.id, true)}
                onAudit={logAdminAction}
              />
            )}

            {activeTab === 'governance' && canAccessTab('governance') && (
              <GovernanceAndRopaTab
                config={governanceConfig}
                messages={messages}
                quizSubmissions={quizSubmissions}
                consentRecords={consentRecords}
                staffProfiles={staffProfiles}
                currentUserRole={activeRole}
                currentUserId={currentUser?.id}
                onChange={setGovernanceConfig}
                onShowToast={showToast}
                onRefresh={() => loadAllData(currentUser?.id, true)}
                onAudit={logAdminAction}
              />
            )}

            {activeTab === 'legal_docs' && canAccessTab('legal_docs') && (
              <LegalDocumentsTab
                config={legalDocsConfig}
                currentUserId={currentUser?.id}
                userEmail={currentUser?.email || ''}
                onChange={setLegalDocsConfig}
                onShowToast={showToast}
                onAudit={logAdminAction}
              />
            )}

            {activeTab === 'denuncias' && canAccessTab('denuncias') && (
              <WhistleblowerTab
                reports={whistleblowers}
                onShowToast={showToast}
                onRefresh={() => loadAllData(currentUser?.id, true)}
                onAudit={logAdminAction}
              />
            )}

            {activeTab === 'quizzes' && canAccessTab('quizzes') && (
              <QuizzesTab submissions={quizSubmissions} onShowToast={showToast} />
            )}

            {activeTab === 'messages' && canAccessTab('messages') && (
              <MessagesTab
                messages={messages}
                onShowToast={showToast}
                onRefresh={() => loadAllData(currentUser?.id, true)}
                onAudit={logAdminAction}
              />
            )}

            {activeTab === 'audit' && canAccessTab('audit') && (
              <AuditAndSecurityTab
                auditLogs={auditLogs}
                consentRecords={consentRecords}
                profile={profile}
                userEmail={currentUser?.email || ''}
                onShowToast={showToast}
                onRefresh={() => loadAllData(currentUser?.id, true)}
              />
            )}
          </div>
        )}
      </main>

      {/* Global Quick Search / Command Palette */}
      {cmdOpen && (
        <div
          className="admin-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Busca rápida no painel"
          onClick={() => setCmdOpen(false)}
        >
          <div className="cmd-palette-card" onClick={(e) => e.stopPropagation()}>
            <div className="cmd-palette-input-row">
              <Search size={18} color="#64748b" />
              <input
                type="text"
                autoFocus
                placeholder="Buscar módulo, protocolo LGPD, denúncia, artigo ou processo ROPA..."
                value={cmdQuery}
                onChange={(e) => setCmdQuery(e.target.value)}
              />
              <button type="button" className="modal-close-btn" onClick={() => setCmdOpen(false)}>
                <X size={18} />
              </button>
            </div>

            <div className="cmd-palette-results">
              {(() => {
                const q = cmdQuery.trim().toLowerCase();
                const allModuleItems: { label: string; category: string; tab: DashboardTab }[] = [
                  { label: 'Visão Geral & Maturidade LGPD', category: 'Módulo', tab: 'overview' },
                  { label: 'Requisições de Titulares (Art. 18)', category: 'LGPD', tab: 'lgpd' },
                  { label: 'Banner de Cookies & Consentimentos', category: 'LGPD', tab: 'cookies' },
                  { label: 'Governança, Mapeamento ROPA & Incidentes', category: 'LGPD', tab: 'governance' },
                  { label: 'Política de Privacidade & Termos de Uso', category: 'LGPD', tab: 'legal_docs' },
                  { label: 'Canal de Denúncias & Ouvidoria', category: 'Compliance', tab: 'denuncias' },
                  { label: 'Avaliações de Fornecedores (Quiz)', category: 'Compliance', tab: 'quizzes' },
                  { label: 'Artigos, Cartilhas e E-books', category: 'Conteúdo', tab: 'posts' },
                  { label: 'Páginas & Áreas de Atuação', category: 'Conteúdo', tab: 'pages' },
                  { label: 'Configurações Gerais, Conta & Sistema', category: 'Sistema', tab: 'settings' },
                  { label: 'Textos da Home & Identidade', category: 'Conteúdo', tab: 'content' },
                  { label: 'Mensagens de Contato', category: 'Atendimento', tab: 'messages' },
                  { label: 'Auditoria & Segurança', category: 'Sistema', tab: 'audit' },
                ];
                const moduleItems = allModuleItems.filter((m) => canAccessTab(m.tab));

                const matchedModules = moduleItems.filter(
                  (m) => !q || m.label.toLowerCase().includes(q) || m.category.toLowerCase().includes(q)
                );

                const matchedLgpd = q
                  ? lgpdRequests
                      .filter(
                        (r) =>
                          r.protocol.toLowerCase().includes(q) ||
                          r.requester_name.toLowerCase().includes(q)
                      )
                      .slice(0, 4)
                  : [];

                const matchedPosts = q
                  ? posts.filter((p) => p.title.toLowerCase().includes(q)).slice(0, 4)
                  : [];

                const matchedRopa = q
                  ? governanceConfig.ropaRecords
                      .filter(
                        (r) =>
                          r.processName.toLowerCase().includes(q) ||
                          r.area.toLowerCase().includes(q)
                      )
                      .slice(0, 4)
                  : [];

                const matchedMsgs = q
                  ? messages
                      .filter(
                        (m) =>
                          m.name.toLowerCase().includes(q) ||
                          (m.subject || '').toLowerCase().includes(q)
                      )
                      .slice(0, 4)
                  : [];

                const totalResults =
                  matchedModules.length +
                  matchedLgpd.length +
                  matchedPosts.length +
                  matchedRopa.length +
                  matchedMsgs.length;

                if (totalResults === 0) {
                  return <p className="cmd-empty">Nenhum resultado encontrado para "{cmdQuery}".</p>;
                }

                return (
                  <>
                    {matchedModules.map((m) => (
                      <button
                        key={m.tab}
                        type="button"
                        className="cmd-result-item"
                        onClick={() => {
                          handleSelectTab(m.tab);
                          setCmdOpen(false);
                        }}
                      >
                        <div>
                          <strong>{m.label}</strong>
                          <small>{m.category}</small>
                        </div>
                        <ArrowRight size={14} />
                      </button>
                    ))}
                    {matchedLgpd.map((r) => (
                      <button
                        key={`lgpd-${r.id}`}
                        type="button"
                        className="cmd-result-item"
                        onClick={() => {
                          handleSelectTab('lgpd');
                          setCmdOpen(false);
                        }}
                      >
                        <div>
                          <strong>{r.protocol} — {r.requester_name}</strong>
                          <small>Requisição LGPD</small>
                        </div>
                        <ArrowRight size={14} />
                      </button>
                    ))}
                    {matchedRopa.map((r) => (
                      <button
                        key={`ropa-${r.id}`}
                        type="button"
                        className="cmd-result-item"
                        onClick={() => {
                          handleSelectTab('governance');
                          setCmdOpen(false);
                        }}
                      >
                        <div>
                          <strong>{r.processName}</strong>
                          <small>Mapeamento ROPA · {r.area}</small>
                        </div>
                        <ArrowRight size={14} />
                      </button>
                    ))}
                    {matchedPosts.map((p) => (
                      <button
                        key={`post-${p.id}`}
                        type="button"
                        className="cmd-result-item"
                        onClick={() => {
                          handleSelectTab('posts');
                          setCmdOpen(false);
                        }}
                      >
                        <div>
                          <strong>{p.title}</strong>
                          <small>Artigo / Publicação</small>
                        </div>
                        <ArrowRight size={14} />
                      </button>
                    ))}
                    {matchedMsgs.map((m) => (
                      <button
                        key={`msg-${m.id}`}
                        type="button"
                        className="cmd-result-item"
                        onClick={() => {
                          handleSelectTab('messages');
                          setCmdOpen(false);
                        }}
                      >
                        <div>
                          <strong>{m.name} — {m.subject || 'Contato'}</strong>
                          <small>Mensagem</small>
                        </div>
                        <ArrowRight size={14} />
                      </button>
                    ))}
                  </>
                );
              })()}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
