import React, { useState, useEffect } from 'react';
import { HelpCircle, ChevronDown, ChevronUp, Lightbulb } from 'lucide-react';

export interface GuideItem {
  label: string;
  description: string;
}

interface PageGuideBannerProps {
  pageKey: string;
  title: string;
  summary: string;
  items: GuideItem[];
  tip?: string;
}

const STORAGE_PREFIX = 'mh_admin_guide_collapsed_';

/**
 * Guia explicativo amigável exibido no topo de cada página do painel administrativo.
 * Ajuda qualquer membro da equipe a entender em linguagem simples o que a tela faz
 * e para que serve cada opção, podendo ser recolhido a qualquer momento.
 */
export const PageGuideBanner: React.FC<PageGuideBannerProps> = ({
  pageKey,
  title,
  summary,
  items,
  tip,
}) => {
  const [collapsed, setCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem(`${STORAGE_PREFIX}${pageKey}`) === '1';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    try {
      setCollapsed(localStorage.getItem(`${STORAGE_PREFIX}${pageKey}`) === '1');
    } catch {
      setCollapsed(false);
    }
  }, [pageKey]);

  const toggleCollapsed = () => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(`${STORAGE_PREFIX}${pageKey}`, next ? '1' : '0');
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };

  return (
    <section className={`page-guide-banner no-print ${collapsed ? 'is-collapsed' : ''}`} aria-label={title}>
      <div className="page-guide-header">
        <div className="page-guide-title-wrap">
          <span className="page-guide-icon" aria-hidden="true">
            <HelpCircle size={18} />
          </span>
          <div>
            <h3>{title}</h3>
            <p>{summary}</p>
          </div>
        </div>

        <button
          type="button"
          className="page-guide-toggle-btn"
          onClick={toggleCollapsed}
          aria-expanded={!collapsed}
        >
          {collapsed ? (
            <>
              <span>Ver explicação</span>
              <ChevronDown size={15} />
            </>
          ) : (
            <>
              <span>Ocultar guia</span>
              <ChevronUp size={15} />
            </>
          )}
        </button>
      </div>

      {!collapsed && (
        <div className="page-guide-body">
          <div className="page-guide-grid">
            {items.map((item) => (
              <div key={item.label} className="page-guide-item">
                <strong>{item.label}</strong>
                <span>{item.description}</span>
              </div>
            ))}
          </div>

          {tip && (
            <div className="page-guide-tip">
              <Lightbulb size={15} aria-hidden="true" />
              <span>{tip}</span>
            </div>
          )}
        </div>
      )}
    </section>
  );
};
