import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { SEO } from '../../components/SEO';
import { supabase } from '../../lib/supabase';
import { APP_VERSION } from '../../config/version';
import { Lock, Mail, AlertCircle, Shield, Eye, EyeOff, ArrowLeft, Clock } from 'lucide-react';

/**
 * Feature flag temporária: 2FA removido da interface até habilitação completa no ambiente.
 * A estrutura de verificação MFA permanece preservada para futura reativação segura.
 */
const MFA_UI_ENABLED = false;

const LOGIN_ATTEMPTS_KEY = 'mh_admin_login_guard_v2';
const MAX_FAILED_ATTEMPTS = 5;

interface LoginGuardState {
  failures: number;
  lockoutStage: number;
  lockedUntil: number;
}

function getProgressiveLockoutSeconds(stage: number): number {
  if (stage <= 1) return 60;
  if (stage === 2) return 180;
  return 600;
}

function readLoginGuard(): LoginGuardState {
  try {
    const raw = localStorage.getItem(LOGIN_ATTEMPTS_KEY);
    if (!raw) return { failures: 0, lockoutStage: 0, lockedUntil: 0 };
    const parsed = JSON.parse(raw);
    return {
      failures: Number(parsed?.failures) || 0,
      lockoutStage: Number(parsed?.lockoutStage) || 0,
      lockedUntil: Number(parsed?.lockedUntil) || 0,
    };
  } catch {
    return { failures: 0, lockoutStage: 0, lockedUntil: 0 };
  }
}

function writeLoginGuard(state: LoginGuardState): void {
  try {
    localStorage.setItem(LOGIN_ATTEMPTS_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

function translateAuthError(message?: string): string {
  if (!message) return 'E-mail ou senha inválidos. Verifique os dados informados.';
  const lower = message.toLowerCase();
  if (lower.includes('perfil administrativo') || lower.includes('aguarde')) {
    return message;
  }
  if (lower.includes('invalid login credentials') || lower.includes('email not confirmed')) {
    return 'E-mail ou senha inválidos. Verifique os dados informados.';
  }
  if (lower.includes('too many requests') || lower.includes('rate limit')) {
    return 'Muitas tentativas seguidas. Aguarde alguns instantes e tente novamente.';
  }
  if (
    lower.includes('failed to fetch') ||
    lower.includes('networkerror') ||
    lower.includes('load failed') ||
    lower.includes('fetch')
  ) {
    return 'Serviço de autenticação temporariamente indisponível. Verifique sua conexão com a internet e tente novamente em instantes.';
  }
  return 'Não foi possível concluir o acesso no momento. Verifique suas credenciais e tente novamente.';
}

export const AdminLogin: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [lockSecondsLeft, setLockSecondsLeft] = useState(0);

  const navigate = useNavigate();
  const location = useLocation();

  // Exibe aviso caso redirecionado por inatividade ou sessão expirada
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const reason = params.get('motivo');
    if (reason === 'inatividade') {
      setInfoMsg('Sua sessão foi encerrada automaticamente por inatividade para proteger os dados do sistema.');
    } else if (reason === 'nao_autorizado') {
      setErrorMsg('Esta conta não possui perfil administrativo autorizado para acessar o painel.');
    }
  }, [location.search]);

  // Contador regressivo de proteção contra força bruta
  useEffect(() => {
    const syncLock = () => {
      const guard = readLoginGuard();
      const remaining = Math.ceil((guard.lockedUntil - Date.now()) / 1000);
      setLockSecondsLeft(remaining > 0 ? remaining : 0);
    };
    syncLock();
    const timer = window.setInterval(syncLock, 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    let active = true;
    async function checkExistingSession() {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!active || !session?.user) return;

      // Valida se o usuário autenticado possui perfil administrativo ativo
      const { data: profile } = await supabase
        .from('profiles')
        .select('id, role')
        .eq('id', session.user.id)
        .maybeSingle();

      if (!active) return;

      if (!profile || !['admin', 'dpo', 'editor'].includes(profile.role)) {
        await supabase.auth.signOut();
        setErrorMsg('Esta conta não possui perfil administrativo autorizado.');
        return;
      }

      // Estrutura preservada para futura reativação de 2FA (MFA_UI_ENABLED = false)
      if (MFA_UI_ENABLED) {
        try {
          await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
        } catch {
          // Reservado para implementação futura
        }
      }

      navigate('/admin/dashboard');
    }
    checkExistingSession();
    return () => {
      active = false;
    };
  }, [navigate]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);

    const guard = readLoginGuard();
    if (guard.lockedUntil > Date.now()) {
      const secs = Math.ceil((guard.lockedUntil - Date.now()) / 1000);
      setLockSecondsLeft(secs);
      setErrorMsg(`Muitas tentativas incorretas. Aguarde ${secs} segundo(s) antes de tentar novamente.`);
      return;
    }

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !password) {
      setErrorMsg('Informe seu e-mail institucional e senha.');
      return;
    }

    setLoading(true);

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password,
      });

      if (error) throw error;

      // Verificação obrigatória de perfil administrativo no banco (RBAC)
      const userId = data.user?.id;
      const { data: profile, error: profileErr } = userId
        ? await supabase.from('profiles').select('id, role').eq('id', userId).maybeSingle()
        : { data: null, error: null };

      if (profileErr || !profile || !['admin', 'dpo', 'editor'].includes(profile.role)) {
        await supabase.auth.signOut();
        throw new Error('Sua conta não possui perfil administrativo autorizado para acessar este painel.');
      }

      // Reset do contador de tentativas após login bem-sucedido
      writeLoginGuard({ failures: 0, lockoutStage: 0, lockedUntil: 0 });
      setLockSecondsLeft(0);

      // Registro best-effort na trilha de auditoria
      try {
        await supabase.from('audit_log').insert({
          user_id: userId,
          user_email: cleanEmail,
          action: 'LOGIN',
          table_name: 'auth.sessions',
          record_id: userId || cleanEmail,
          new_data: { role: profile.role, at: new Date().toISOString() },
        });
      } catch {
        // Non-blocking audit
      }

      navigate('/admin/dashboard');
    } catch (err: any) {
      const current = readLoginGuard();
      const nextFailures = current.failures + 1;
      const reachedLimit = nextFailures >= MAX_FAILED_ATTEMPTS;
      const nextStage = reachedLimit ? current.lockoutStage + 1 : current.lockoutStage;
      const lockSecs = reachedLimit ? getProgressiveLockoutSeconds(nextStage) : 0;
      const lockedUntil = reachedLimit ? Date.now() + lockSecs * 1000 : 0;
      writeLoginGuard({
        failures: reachedLimit ? 0 : nextFailures,
        lockoutStage: nextStage,
        lockedUntil,
      });
      if (lockedUntil > 0) {
        setLockSecondsLeft(lockSecs);
        setErrorMsg(
          `Limite de ${MAX_FAILED_ATTEMPTS} tentativas excedido. Por segurança, aguarde ${lockSecs} segundos para tentar novamente.`
        );
      } else {
        setErrorMsg(translateAuthError(err?.message));
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="admin-login-page">
      <SEO title="Painel Administrativo | Mascârello Haus Advocacia" noindex={true} />

      <div className="admin-login-box">
        <div className="admin-login-header">
          <img src="/assets/logo2025.png" alt="Mascârello Haus Advocacia" className="admin-logo" />
          <h2>Painel Administrativo</h2>
          <p>Acesso restrito a administradores, encarregados (DPO) e editores autorizados.</p>
        </div>

        {infoMsg && (
          <div className="login-info-banner" role="status">
            <Clock size={17} />
            <span>{infoMsg}</span>
          </div>
        )}

        {errorMsg && (
          <div className="form-error-banner" role="alert" style={{ margin: '18px 0' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <AlertCircle size={18} style={{ flexShrink: 0 }} />
              <span>{errorMsg}</span>
            </div>
          </div>
        )}

        <form onSubmit={handleLogin} style={{ marginTop: '20px' }} noValidate>
          <div className="form-group">
            <label className="form-label" htmlFor="admin-email">
              E-mail Institucional
            </label>
            <div className="input-with-icon">
              <Mail size={18} className="input-icon" aria-hidden="true" />
              <input
                id="admin-email"
                type="email"
                autoComplete="email"
                className="form-control with-icon"
                required
                disabled={loading || lockSecondsLeft > 0}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nome@mascarellohaus.adv.br"
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="admin-password">
              Senha de Acesso
            </label>
            <div className="input-with-icon">
              <Lock size={18} className="input-icon" aria-hidden="true" />
              <input
                id="admin-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                className="form-control with-icon with-right-btn"
                required
                disabled={loading || lockSecondsLeft > 0}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
              />
              <button
                type="button"
                className="password-toggle-btn"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
              >
                {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            style={{ width: '100%', marginTop: '20px' }}
            disabled={loading || lockSecondsLeft > 0}
          >
            {lockSecondsLeft > 0
              ? `Aguarde ${lockSecondsLeft}s por segurança...`
              : loading
              ? 'Validando credenciais...'
              : 'Acessar Painel'}
          </button>
        </form>

        <div className="admin-login-footer">
          <Shield size={14} aria-hidden="true" />
          <span>Conexão criptografada, acesso auditado e em conformidade com a LGPD</span>
        </div>

        <div className="admin-login-back">
          <Link to="/">
            <ArrowLeft size={14} /> Voltar ao site oficial
          </Link>
          <span>
            <a href="https://www.apexcode.dev.br/" target="_blank" rel="noopener noreferrer">
              ApexCode
            </a>{' '}
            · v{APP_VERSION}
          </span>
        </div>
      </div>

      <style>{`
        .admin-login-page {
          min-height: 100vh;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 28px 16px;
          background: linear-gradient(135deg, #f5f7f8 0%, #e7decf 100%);
        }
        .admin-login-box {
          background: #ffffff;
          border: 1px solid #e2e8f0;
          border-radius: 14px;
          padding: 36px 32px;
          max-width: 440px;
          width: 100%;
          box-shadow: 0 18px 40px rgba(7, 33, 30, 0.1);
        }
        .admin-login-header {
          text-align: center;
        }
        .admin-logo {
          height: 52px;
          width: auto;
          margin-bottom: 16px;
          object-fit: contain;
        }
        .admin-login-header h2 {
          font-size: 1.55rem;
          margin-bottom: 6px;
          color: var(--color-primary);
        }
        .admin-login-header p {
          color: var(--color-text-muted);
          font-size: 0.88rem;
          line-height: 1.5;
          margin: 0;
        }
        .login-info-banner {
          margin: 16px 0 0;
          padding: 11px 14px;
          border-radius: 8px;
          background: #eff6ff;
          border: 1px solid #bfdbfe;
          color: #1e40af;
          font-size: 0.84rem;
          display: flex;
          align-items: flex-start;
          gap: 8px;
          line-height: 1.45;
        }
        .input-with-icon {
          position: relative;
        }
        .input-icon {
          position: absolute;
          left: 14px;
          top: 50%;
          transform: translateY(-50%);
          color: #94a3b8;
          pointer-events: none;
        }
        .form-control.with-icon {
          padding-left: 44px;
        }
        .form-control.with-right-btn {
          padding-right: 44px;
        }
        .password-toggle-btn {
          position: absolute;
          right: 10px;
          top: 50%;
          transform: translateY(-50%);
          background: none;
          border: none;
          color: #64748b;
          cursor: pointer;
          padding: 6px;
          display: inline-flex;
        }
        .admin-login-footer {
          margin-top: 24px;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 6px;
          font-size: 0.76rem;
          color: #64748b;
          text-align: center;
        }
        .admin-login-back {
          margin-top: 16px;
          padding-top: 16px;
          border-top: 1px solid #e2e8f0;
          display: flex;
          justify-content: space-between;
          align-items: center;
          flex-wrap: wrap;
          gap: 10px;
          font-size: 0.78rem;
          color: #64748b;
        }
        .admin-login-back a {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          color: var(--color-primary);
          font-weight: 600;
          text-decoration: none;
        }
        @media (max-width: 480px) {
          .admin-login-box {
            padding: 26px 20px;
          }
        }
      `}</style>
    </div>
  );
};
