import React from 'react';
import { ServerCrash, RefreshCw, Home } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(): void {
    // Intencionalmente não exibe stack traces nem dados pessoais no console público.
  }

  handleReload = (): void => {
    this.setState({ hasError: false });
    window.location.reload();
  };

  render(): React.ReactNode {
    if (this.state.hasError) {
      return (
        <div
          role="alert"
          style={{
            minHeight: '100vh',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '24px',
            backgroundColor: '#f8f9fa',
            fontFamily: 'var(--font-sans, system-ui, sans-serif)',
          }}
        >
          <div
            style={{
              maxWidth: '520px',
              width: '100%',
              backgroundColor: '#ffffff',
              borderRadius: '14px',
              padding: '40px 28px',
              textAlign: 'center',
              border: '1px solid #e2e8f0',
              boxShadow: '0 12px 32px rgba(13, 55, 50, 0.08)',
            }}
          >
            <div
              style={{
                width: '64px',
                height: '64px',
                borderRadius: '50%',
                margin: '0 auto 18px',
                backgroundColor: 'rgba(13, 55, 50, 0.08)',
                color: '#0d3732',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <ServerCrash size={30} aria-hidden="true" />
            </div>
            <h1 style={{ fontSize: '1.5rem', color: '#0d3732', marginBottom: '12px' }}>
              Instabilidade temporária
            </h1>
            <p style={{ color: '#475569', fontSize: '0.95rem', lineHeight: 1.65, marginBottom: '24px' }}>
              Não foi possível carregar esta tela no momento. Tente atualizar a página ou retornar ao início.
            </p>
            <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={this.handleReload}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '12px 20px',
                  borderRadius: '8px',
                  border: 'none',
                  backgroundColor: '#0d3732',
                  color: '#ffffff',
                  fontWeight: 600,
                  cursor: 'pointer',
                  minHeight: '44px',
                }}
              >
                <RefreshCw size={16} aria-hidden="true" /> Atualizar página
              </button>
              <a
                href="/"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '12px 20px',
                  borderRadius: '8px',
                  border: '1px solid #0d3732',
                  backgroundColor: 'transparent',
                  color: '#0d3732',
                  fontWeight: 600,
                  textDecoration: 'none',
                  minHeight: '44px',
                }}
              >
                <Home size={16} aria-hidden="true" /> Página Inicial
              </a>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
