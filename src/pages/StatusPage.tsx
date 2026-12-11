import React from 'react';
import { Link } from 'react-router-dom';
import { SEO } from '../components/SEO';
import { ShieldAlert, FileQuestion, Clock, ServerCrash, ArrowLeft, Home, Mail } from 'lucide-react';

export type StatusCode = 403 | 404 | 429 | 500;

interface StatusPageProps {
  code?: StatusCode;
  onRetry?: () => void;
}

const STATUS_CONTENT: Record<
  StatusCode,
  {
    seoTitle: string;
    badge: string;
    heading: string;
    description: string;
    Icon: React.FC<{ size?: number; 'aria-hidden'?: boolean }>;
  }
> = {
  404: {
    seoTitle: 'Página não encontrada | Mascârello Haus Advocacia',
    badge: 'Erro 404',
    heading: 'Página não encontrada',
    description:
      'O endereço que você procurou não foi localizado ou pode ter sido movido. Utilize os links abaixo para continuar navegando pelo site.',
    Icon: FileQuestion,
  },
  403: {
    seoTitle: 'Acesso restrito | Mascârello Haus Advocacia',
    badge: 'Erro 403',
    heading: 'Acesso não autorizado',
    description:
      'Você não possui permissão para visualizar este recurso. Caso acredite que se trata de um engano, entre em contato com o escritório.',
    Icon: ShieldAlert,
  },
  429: {
    seoTitle: 'Muitas solicitações | Mascârello Haus Advocacia',
    badge: 'Erro 429',
    heading: 'Muitas solicitações em pouco tempo',
    description:
      'Para proteger o site e seus dados, limitamos o volume de requisições consecutivas. Aguarde alguns instantes e tente novamente.',
    Icon: Clock,
  },
  500: {
    seoTitle: 'Instabilidade temporária | Mascârello Haus Advocacia',
    badge: 'Erro 500',
    heading: 'Não foi possível concluir sua solicitação',
    description:
      'Ocorreu uma instabilidade momentânea ao carregar esta página. Tente novamente em instantes ou retorne à página inicial.',
    Icon: ServerCrash,
  },
};

export const StatusPage: React.FC<StatusPageProps> = ({ code = 404, onRetry }) => {
  const info = STATUS_CONTENT[code];
  const Icon = info.Icon;

  return (
    <section
      className="section-padding bg-light"
      style={{ minHeight: '72vh', display: 'flex', alignItems: 'center' }}
      aria-labelledby="status-page-heading"
    >
      <SEO title={info.seoTitle} noindex={true} />

      <div className="container" style={{ maxWidth: '680px', textAlign: 'center' }}>
        <div
          style={{
            backgroundColor: '#ffffff',
            borderRadius: '14px',
            padding: '48px 32px',
            boxShadow: '0 12px 36px rgba(13, 55, 50, 0.08)',
            border: '1px solid #e2e8f0',
          }}
        >
          <div
            style={{
              width: '72px',
              height: '72px',
              borderRadius: '50%',
              margin: '0 auto 20px',
              backgroundColor: 'rgba(13, 55, 50, 0.08)',
              color: 'var(--color-primary)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Icon size={34} aria-hidden={true} />
          </div>

          <span
            style={{
              display: 'inline-block',
              padding: '4px 12px',
              borderRadius: '999px',
              backgroundColor: 'rgba(203, 171, 122, 0.2)',
              color: 'var(--color-primary)',
              fontSize: '0.82rem',
              fontWeight: 700,
              letterSpacing: '0.04em',
              textTransform: 'uppercase',
              marginBottom: '14px',
            }}
          >
            {info.badge}
          </span>

          <h1
            id="status-page-heading"
            style={{
              fontFamily: 'var(--font-serif)',
              fontSize: 'clamp(1.65rem, 4vw, 2.25rem)',
              color: 'var(--color-primary)',
              marginBottom: '14px',
              lineHeight: 1.25,
            }}
          >
            {info.heading}
          </h1>

          <p
            style={{
              color: 'var(--color-text-muted)',
              fontSize: '1rem',
              lineHeight: 1.7,
              marginBottom: '28px',
            }}
          >
            {info.description}
          </p>

          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: '12px',
              justifyContent: 'center',
            }}
          >
            {onRetry && (
              <button type="button" onClick={onRetry} className="btn btn-primary">
                Tentar novamente
              </button>
            )}
            <Link to="/" className="btn btn-primary" style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
              <Home size={16} aria-hidden="true" /> Página Inicial
            </Link>
            <Link
              to="/artigos-e-publicacoes/"
              className="btn btn-outline"
              style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}
            >
              <ArrowLeft size={16} aria-hidden="true" /> Artigos e Publicações
            </Link>
            <Link
              to="/contato/"
              className="btn btn-outline"
              style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}
            >
              <Mail size={16} aria-hidden="true" /> Fale Conosco
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
};

export default StatusPage;
