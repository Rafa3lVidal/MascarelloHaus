import React, { useState, useEffect } from 'react';
import {
  Clock,
  ShieldCheck,
  Search,
  Download,
  Eye,
  X,
  Lock,
  ExternalLink,
  Mail,
  MessageCircle,
  Info,
  KeyRound,
} from 'lucide-react';
import { supabase } from '../../../lib/supabase';
import { APP_VERSION } from '../../../config/version';
import {
  AuditLogRecord,
  ConsentRecord,
  ROLE_LABELS,
  UserProfile,
  exportToCsv,
  formatDateTimeBR,
  formatFriendlyError,
} from '../types';
import { FieldHelp } from './FieldHelp';

/**
 * Feature flag temporária: autenticação de dois fatores (2FA) oculta da interface
 * até preparação definitiva no ambiente. A estrutura no banco (`profiles.mfa_enabled`)
 * e a integração nativa do Supabase Auth permanecem preservadas para reativação futura.
 */
export const MFA_ADMIN_UI_ENABLED = false;

interface AuditAndSecurityTabProps {
  auditLogs: AuditLogRecord[];
  consentRecords: ConsentRecord[];
  profile: UserProfile | null;
  userEmail: string;
  onShowToast: (type: 'success' | 'error', message: string) => void;
  onRefresh: () => Promise<void>;
}

export const AuditAndSecurityTab: React.FC<AuditAndSecurityTabProps> = ({
  auditLogs,
  consentRecords,
  profile,
  userEmail,
  onShowToast,
  onRefresh,
}) => {
  const [subTab, setSubTab] = useState<'audit' | 'consents' | 'security'>('audit');
  const [searchTerm, setSearchTerm] = useState('');
  const [actionFilter, setActionFilter] = useState<string>('all');
  const [selectedLog, setSelectedLog] = useState<AuditLogRecord | null>(null);

  // Password change state
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [updatingPassword, setUpdatingPassword] = useState(false);

  useEffect(() => {
    if (!selectedLog) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedLog(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selectedLog]);

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 10) {
      onShowToast('error', 'A nova senha deve conter pelo menos 10 caracteres.');
      return;
    }
    if (!/[A-Z]/.test(newPassword) || !/[a-z]/.test(newPassword) || !/\d/.test(newPassword)) {
      onShowToast('error', 'A senha deve combinar letras maiúsculas, minúsculas e ao menos um número.');
      return;
    }
    if (newPassword !== confirmPassword) {
      onShowToast('error', 'A confirmação da senha não confere.');
      return;
    }

    setUpdatingPassword(true);
    try {
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) throw error;
      setNewPassword('');
      setConfirmPassword('');
      onShowToast('success', 'Senha de acesso atualizada com sucesso!');
      await onRefresh();
    } catch (err: any) {
      onShowToast('error', formatFriendlyError(err, 'Não foi possível alterar a senha.'));
    } finally {
      setUpdatingPassword(false);
    }
  };

  const uniqueActions = Array.from(new Set(auditLogs.map((l) => l.action))).sort();

  const filteredLogs = auditLogs.filter((log) => {
    const q = searchTerm.toLowerCase();
    const matchesSearch =
      log.action.toLowerCase().includes(q) ||
      log.table_name.toLowerCase().includes(q) ||
      log.record_id.toLowerCase().includes(q) ||
      (log.user_email || '').toLowerCase().includes(q);
    const matchesAction = actionFilter === 'all' || log.action === actionFilter;
    return matchesSearch && matchesAction;
  });

  const filteredConsents = consentRecords.filter((c) => {
    const q = searchTerm.toLowerCase();
    return (
      c.consent_type.toLowerCase().includes(q) ||
      c.policy_version.toLowerCase().includes(q) ||
      (c.user_identifier || '').toLowerCase().includes(q)
    );
  });

  return (
    <div>
      <div className="toolbar-bar">
        <div className="toolbar-filters">
          <div className="subtab-pills">
            <button
              type="button"
              className={`subtab-pill ${subTab === 'audit' ? 'active' : ''}`}
              onClick={() => setSubTab('audit')}
            >
              <Clock size={14} /> Trilha de Auditoria ({auditLogs.length})
            </button>
            <button
              type="button"
              className={`subtab-pill ${subTab === 'consents' ? 'active' : ''}`}
              onClick={() => setSubTab('consents')}
            >
              <ShieldCheck size={14} /> Consentimentos LGPD ({consentRecords.length})
            </button>
            <button
              type="button"
              className={`subtab-pill ${subTab === 'security' ? 'active' : ''}`}
              onClick={() => setSubTab('security')}
            >
              <KeyRound size={14} /> Segurança & Suporte
            </button>
          </div>

          {subTab !== 'security' && (
            <div className="search-box">
              <Search size={16} color="#94a3b8" />
              <input
                type="text"
                placeholder={
                  subTab === 'audit'
                    ? 'Filtrar por ação, tabela, registro ou usuário...'
                    : 'Filtrar por tipo de consentimento ou versão...'
                }
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          )}

          {subTab === 'audit' && uniqueActions.length > 0 && (
            <select
              className="filter-select"
              value={actionFilter}
              onChange={(e) => setActionFilter(e.target.value)}
              aria-label="Filtrar eventos por tipo de ação"
            >
              <option value="all">Todas as Ações ({auditLogs.length})</option>
              {uniqueActions.map((act) => (
                <option key={act} value={act}>
                  {act}
                </option>
              ))}
            </select>
          )}
        </div>

        {subTab !== 'security' && (
          <div className="toolbar-actions">
            <button
              type="button"
              className="btn-outline-admin"
              onClick={() => {
                if (subTab === 'audit') {
                  exportToCsv(
                    `auditoria-${new Date().toISOString().slice(0, 10)}.csv`,
                    ['ID', 'Ação', 'Tabela', 'Registro', 'Usuário', 'Data/Hora'],
                    filteredLogs.map((l) => [
                      l.id,
                      l.action,
                      l.table_name,
                      l.record_id,
                      l.user_email || '-',
                      formatDateTimeBR(l.created_at),
                    ])
                  );
                } else {
                  exportToCsv(
                    `consentimentos-lgpd-${new Date().toISOString().slice(0, 10)}.csv`,
                    ['Tipo', 'Concedido', 'Identificador', 'Versão Política', 'Data/Hora'],
                    filteredConsents.map((c) => [
                      c.consent_type,
                      c.granted ? 'Sim' : 'Não',
                      c.user_identifier || '-',
                      c.policy_version,
                      formatDateTimeBR(c.created_at),
                    ])
                  );
                }
              }}
            >
              <Download size={15} /> Exportar CSV
            </button>
          </div>
        )}
      </div>

      {subTab === 'audit' && (
        <div className="table-responsive">
          {filteredLogs.length === 0 ? (
            <div className="table-empty-cell">
              Nenhum evento de auditoria registrado ou visível para os filtros aplicados.
            </div>
          ) : (
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Ação</th>
                  <th>Tabela / Módulo</th>
                  <th>Registro</th>
                  <th>Usuário</th>
                  <th>Data / Hora</th>
                  <th>Detalhes</th>
                </tr>
              </thead>
              <tbody>
                {filteredLogs.map((log) => (
                  <tr key={log.id}>
                    <td>
                      <span
                        className={`badge-tone ${
                          log.action === 'DELETE' || log.action === 'RETENTION_PURGE'
                            ? 'danger'
                            : log.action === 'INSERT' || log.action === 'LOGIN'
                            ? 'success'
                            : log.action === 'ANONYMIZE_SUBJECT'
                            ? 'warning'
                            : 'info'
                        }`}
                      >
                        {log.action}
                      </span>
                    </td>
                    <td>
                      <code className="slug-code">{log.table_name}</code>
                    </td>
                    <td>{log.record_id}</td>
                    <td>{log.user_email || 'Sistema'}</td>
                    <td className="tabular-nums">{formatDateTimeBR(log.created_at)}</td>
                    <td>
                      {(log.old_data || log.new_data) && (
                        <button
                          type="button"
                          className="table-action-btn view"
                          onClick={() => setSelectedLog(log)}
                          title="Visualizar detalhes da alteração"
                          aria-label={`Visualizar detalhes do registro de auditoria ${log.id}`}
                        >
                          <Eye size={14} />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {subTab === 'consents' && (
        <div className="table-responsive">
          {filteredConsents.length === 0 ? (
            <div className="table-empty-cell">Nenhum registro de consentimento localizado.</div>
          ) : (
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Finalidade / Tipo</th>
                  <th>Consentimento</th>
                  <th>Versão da Política</th>
                  <th>Identificador</th>
                  <th>Data / Hora</th>
                </tr>
              </thead>
              <tbody>
                {filteredConsents.map((c) => (
                  <tr key={c.id}>
                    <td>
                      <strong>{c.consent_type}</strong>
                    </td>
                    <td>
                      <span className={`badge-tone ${c.granted ? 'success' : 'danger'}`}>
                        {c.granted ? 'Concedido' : 'Recusado / Revogado'}
                      </span>
                    </td>
                    <td>
                      <code className="slug-code">v{c.policy_version}</code>
                    </td>
                    <td>{c.user_identifier || 'Anônimo'}</td>
                    <td className="tabular-nums">{formatDateTimeBR(c.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {subTab === 'security' && (
        <div className="settings-form-container">
          <div className="security-cards-grid">
            {/* Card 1: Conta & Perfil */}
            <div className="security-card">
              <div className="security-card-header">
                <Lock size={18} />
                <h3>Perfil de Acesso & Controles Ativos</h3>
              </div>
              <div className="detail-info-grid" style={{ marginTop: '12px' }}>
                <div>
                  <small>Nome Completo</small>
                  <strong>{profile?.full_name || userEmail}</strong>
                </div>
                <div>
                  <small>E-mail</small>
                  <strong>{profile?.email || userEmail}</strong>
                </div>
                <div>
                  <small>Perfil de Acesso</small>
                  <span className="badge-tone info">
                    {profile?.role ? ROLE_LABELS[profile.role] || profile.role : 'Equipe'}
                  </span>
                </div>
                <div>
                  <small>Proteção de Sessão</small>
                  <span className="badge-tone success">Isolamento de Dados + Expiração em 60 min</span>
                </div>
              </div>
            </div>

            {/* Card 2: Alterar Senha */}
            <div className="security-card">
              <div className="security-card-header">
                <ShieldCheck size={18} />
                <h3>Atualizar Senha de Acesso</h3>
              </div>
              <p className="settings-section-desc" style={{ marginTop: '8px', marginBottom: '12px' }}>
                Utilize no mínimo 10 caracteres combinando letras maiúsculas, minúsculas e números.
              </p>
              <form onSubmit={handleChangePassword}>
                <div className="form-grid-2">
                  <div className="form-group">
                    <label>
                      Nova Senha (mín. 10 caracteres)
                      <FieldHelp text="Mínimo de 10 caracteres com letras maiúsculas, minúsculas e números." />
                    </label>
                    <input
                      type="password"
                      autoComplete="new-password"
                      className="form-control"
                      minLength={10}
                      required
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="••••••••••"
                    />
                  </div>
                  <div className="form-group">
                    <label>
                      Confirmar Nova Senha
                      <FieldHelp text="Repita exatamente a nova senha para validação." />
                    </label>
                    <input
                      type="password"
                      autoComplete="new-password"
                      className="form-control"
                      minLength={10}
                      required
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="••••••••••"
                    />
                  </div>
                </div>
                <button type="submit" className="btn-save-main" disabled={updatingPassword}>
                  {updatingPassword ? 'Atualizando...' : 'Alterar Senha'}
                </button>
              </form>
            </div>

            {/* Card 3: Sobre, Suporte Técnico & LGPD (ApexCode) */}
            <div className="security-card" style={{ gridColumn: '1 / -1' }}>
              <div className="security-card-header">
                <Info size={18} />
                <h3>Sobre o Sistema, Suporte & Privacidade (LGPD)</h3>
              </div>
              <p className="settings-section-desc" style={{ marginTop: '8px', marginBottom: '12px' }}>
                Plataforma administrativa (<strong>versão {APP_VERSION}</strong>) desenvolvida, hospedada e mantida pela <strong>ApexCode</strong> em conformidade com a Lei Geral de Proteção de Dados (Lei nº 13.709/2018 — LGPD).
              </p>
              <div className="apexcode-support-links">
                <a
                  href="https://www.apexcode.dev.br/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-outline-admin"
                >
                  <ExternalLink size={14} /> Site Oficial ApexCode
                </a>
                <a
                  href="https://wa.me/5549999281878"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-outline-admin"
                >
                  <MessageCircle size={14} /> Suporte WhatsApp ApexCode
                </a>
                <a
                  href="mailto:contato@apexcode.dev.br"
                  className="btn-outline-admin"
                >
                  <Mail size={14} /> E-mail / LGPD: contato@apexcode.dev.br
                </a>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: DETALHES DO LOG DE AUDITORIA */}
      {selectedLog && (
        <div className="admin-modal-backdrop" role="dialog" aria-modal="true" onClick={() => setSelectedLog(null)}>
          <div className="admin-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="admin-modal-header">
              <h3>Detalhes do Registro de Auditoria #{selectedLog.id}</h3>
              <button type="button" className="modal-close-btn" onClick={() => setSelectedLog(null)} aria-label="Fechar">
                <X size={20} />
              </button>
            </div>
            <div className="admin-modal-form">
              <div className="detail-info-grid">
                <div>
                  <small>Ação</small>
                  <strong>{selectedLog.action}</strong>
                </div>
                <div>
                  <small>Tabela / Módulo</small>
                  <code className="slug-code">{selectedLog.table_name}</code>
                </div>
                <div>
                  <small>Registro</small>
                  <strong>{selectedLog.record_id}</strong>
                </div>
                <div>
                  <small>Usuário</small>
                  <strong>{selectedLog.user_email || 'Sistema'}</strong>
                </div>
              </div>

              {selectedLog.old_data && (
                <div style={{ marginTop: '16px' }}>
                  <small style={{ color: '#64748b', fontWeight: 600 }}>Dados Anteriores</small>
                  <pre className="audit-json-pre">{JSON.stringify(selectedLog.old_data, null, 2)}</pre>
                </div>
              )}

              {selectedLog.new_data && (
                <div style={{ marginTop: '16px' }}>
                  <small style={{ color: '#64748b', fontWeight: 600 }}>Novos Dados</small>
                  <pre className="audit-json-pre">{JSON.stringify(selectedLog.new_data, null, 2)}</pre>
                </div>
              )}

              <div className="admin-modal-actions">
                <button type="button" className="btn-cancel" onClick={() => setSelectedLog(null)}>
                  Fechar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
