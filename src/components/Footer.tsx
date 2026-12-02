import React from 'react';
import { Link } from 'react-router-dom';
import { ExternalLink, Shield, AlertTriangle } from 'lucide-react';
import { LEGAL_CONFIG } from '../config/legal';
import { APP_VERSION } from '../config/version';

export const Footer: React.FC = () => {
  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-main-grid">
          {/* Coluna 1: Logo Branca & Info */}
          <div className="footer-col col-brand">
            <Link to="/">
              <img
                src="/assets/logo2025branca.png"
                alt="Mascârello Haus Advocacia"
                className="footer-logo"
                width={195}
                height={96}
                loading="lazy"
                decoding="async"
              />
            </Link>
            <p className="footer-tagline">
              Mascârello Haus Advocacia e Consultoria Jurídica.<br />
              Para um novo mundo, novas estratégias.
            </p>
            <div className="footer-contacts">
              <p>{LEGAL_CONFIG.company.address}</p>
              <p>E-mail: <a href={`mailto:${LEGAL_CONFIG.contacts.generalEmail}`}>{LEGAL_CONFIG.contacts.generalEmail}</a></p>
              <p>WhatsApp: <a href={LEGAL_CONFIG.contacts.whatsappUrl} target="_blank" rel="noopener noreferrer">{LEGAL_CONFIG.contacts.whatsappDisplay}</a></p>
            </div>
          </div>

          {/* Coluna 2: Links Úteis */}
          <div className="footer-col">
            <h5 className="footer-col-title">Links úteis</h5>
            <ul className="footer-nav-list">
              <li>
                <a href="https://personaldatasafe.com.br/" target="_blank" rel="noopener noreferrer">
                  Personal Data Safe <ExternalLink size={12} aria-hidden="true" />
                </a>
              </li>
              <li>
                <a href="https://www.gov.br/anpd/pt-br" target="_blank" rel="noopener noreferrer">
                  ANPD <ExternalLink size={12} aria-hidden="true" />
                </a>
              </li>
              <li>
                <a href="https://www.tjsc.jus.br/" target="_blank" rel="noopener noreferrer">
                  TJSC <ExternalLink size={12} aria-hidden="true" />
                </a>
              </li>
              <li>
                <a href="https://www.stj.jus.br/sites/portalp/Inicio" target="_blank" rel="noopener noreferrer">
                  STJ <ExternalLink size={12} aria-hidden="true" />
                </a>
              </li>
              <li>
                <a href="https://portal.stf.jus.br/" target="_blank" rel="noopener noreferrer">
                  STF <ExternalLink size={12} aria-hidden="true" />
                </a>
              </li>
            </ul>
          </div>

          {/* Coluna 3: Institucional & Redes Sociais */}
          <div className="footer-col">
            <h5 className="footer-col-title">Navegação & Redes</h5>
            <ul className="footer-nav-list">
              <li><Link to="/quem-somos/">O escritório</Link></li>
              <li><Link to="/areas-de-atuacao/">Áreas de Atuação</Link></li>
              <li><Link to="/artigos-e-publicacoes/">Artigos & Cartilhas</Link></li>
              <li><Link to="/central-de-protecao-de-dados/">Central de Proteção de Dados (LGPD)</Link></li>
              <li><Link to="/central-de-protecao-de-dados/?aba=aviso">Aviso de Privacidade</Link></li>
              <li><Link to="/central-de-protecao-de-dados/?aba=termos">Termos de Uso</Link></li>
              <li><Link to="/questionario-de-conformidade/">Quiz de Conformidade LGPD</Link></li>
              <li><Link to="/codigo-de-conduta/">Código de Conduta</Link></li>
              <li><Link to="/canal-de-denuncias/">Canal de Denúncias</Link></li>
              <li><Link to="/contato/">Contato</Link></li>
              <li><button type="button" onClick={() => window.dispatchEvent(new CustomEvent('open-cookie-preferences'))} className="footer-cookie-btn">Preferências de Cookies 🍪</button></li>
            </ul>

            <div className="footer-social-bar">
              <a href="https://www.instagram.com/mascarellohausadvocacia" target="_blank" rel="noopener noreferrer" aria-label="Instagram da Mascârello Haus">
                <i className="fa-brands fa-instagram" aria-hidden="true"></i>
              </a>
              <a href="https://www.youtube.com/@mascarellohausadvocacia" target="_blank" rel="noopener noreferrer" aria-label="Canal no YouTube da Mascârello Haus">
                <i className="fa-brands fa-youtube" aria-hidden="true"></i>
              </a>
              <a href="https://www.facebook.com/mascarellohausadvocacia/" target="_blank" rel="noopener noreferrer" aria-label="Facebook da Mascârello Haus">
                <i className="fa-brands fa-facebook" aria-hidden="true"></i>
              </a>
              <a href="https://wa.me/554988220982" target="_blank" rel="noopener noreferrer" aria-label="WhatsApp da Mascârello Haus">
                <i className="fa-brands fa-whatsapp" aria-hidden="true"></i>
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Barra Inferior com Central de Proteção de Dados, Canal de Denúncias e Créditos ApexCode */}
      <div className="site-below-footer">
        <div className="container below-footer-flex">
          <p className="copyright-text">
            &copy; {new Date().getFullYear()} {LEGAL_CONFIG.company.tradeName} — CNPJ {LEGAL_CONFIG.company.cnpj} — Todos os direitos reservados.
          </p>
          <div className="footer-lgpd-badge">
            <Link to="/central-de-protecao-de-dados/" className="footer-badge-link">
              <Shield size={13} aria-hidden="true" />
              Central de Proteção de Dados
            </Link>
            <span className="credits-sep" aria-hidden="true">|</span>
            <Link to="/central-de-protecao-de-dados/?aba=aviso" className="footer-badge-link">
              Aviso de Privacidade
            </Link>
            <span className="credits-sep" aria-hidden="true">|</span>
            <Link to="/central-de-protecao-de-dados/?aba=termos" className="footer-badge-link">
              Termos de Uso
            </Link>
            <span className="credits-sep" aria-hidden="true">|</span>
            <Link to="/canal-de-denuncias/" className="footer-badge-link">
              <AlertTriangle size={13} aria-hidden="true" />
              Canal de Denúncias
            </Link>
          </div>
          <div className="apexcode-credits">
            <span>Desenvolvido por </span>
            <a href="https://www.apexcode.dev.br/" target="_blank" rel="noopener noreferrer" className="apex-link">
              <strong>ApexCode</strong>
            </a>
            <span className="credits-sep" aria-hidden="true">·</span>
            <span className="footer-version-tag">v{APP_VERSION}</span>
          </div>
        </div>
      </div>

      <style>{`
        .footer-cookie-btn {
          background: none;
          border: none;
          padding: 0;
          color: rgba(255, 255, 255, 0.78);
          font-family: inherit;
          font-size: 0.9rem;
          cursor: pointer;
          transition: color 0.2s var(--ease-out);
          text-align: start;
        }
        @media (hover: hover) {
          .footer-cookie-btn:hover {
            color: var(--color-accent);
            text-decoration: underline;
          }
        }
        .credits-sep {
          margin: 0 8px;
          color: rgba(255, 255, 255, 0.4);
        }
        .apex-link {
          color: #ffffff !important;
        }
        .apexcode-credits a {
          color: #e7decf;
          text-decoration: none;
          transition: color 0.2s var(--ease-out);
        }
        @media (hover: hover) {
          .apexcode-credits a:hover {
            color: #ffffff;
            text-decoration: underline;
          }
        }

        .site-footer {
          background-color: var(--color-primary);
          color: #ffffff;
          padding-top: 70px;
          border-top: 4px solid var(--color-accent);
          font-family: var(--font-sans);
        }
        .footer-main-grid {
          display: grid;
          grid-template-columns: 1.5fr 1fr 1.2fr;
          gap: 50px;
          padding-bottom: 60px;
        }
        .footer-logo {
          width: 195px;
          height: auto;
          margin-bottom: 20px;
          object-fit: contain;
        }
        .footer-tagline {
          font-size: 0.95rem;
          color: #e7decf;
          line-height: 1.6;
          margin-bottom: 18px;
        }
        .footer-contacts p {
          font-size: 0.88rem;
          color: rgba(255, 255, 255, 0.85);
          margin-bottom: 6px;
        }
        .footer-contacts a {
          color: var(--color-accent);
        }
        @media (hover: hover) {
          .footer-contacts a:hover {
            text-decoration: underline;
          }
        }
        .footer-col-title {
          font-family: 'Poppins', sans-serif;
          color: var(--color-accent);
          font-size: 1.15rem;
          font-weight: 600;
          margin-bottom: 22px;
          position: relative;
        }
        .footer-col-title::after {
          content: '';
          display: block;
          width: 35px;
          height: 2px;
          background-color: var(--color-accent);
          margin-top: 8px;
        }
        .footer-nav-list {
          list-style: none;
          display: flex;
          flex-direction: column;
          gap: 10px;
        }
        .footer-nav-list a {
          color: #ffffff;
          font-size: 0.9rem;
          display: inline-flex;
          align-items: center;
          gap: 6px;
          transition: color 0.2s var(--ease-out), transform 0.2s var(--ease-out);
        }
        @media (hover: hover) {
          .footer-nav-list a:hover {
            color: var(--color-accent);
            transform: translateX(4px);
          }
        }
        .footer-social-bar {
          display: flex;
          gap: 14px;
          margin-top: 25px;
        }
        .footer-social-bar a {
          width: 40px;
          height: 40px;
          border-radius: 50%;
          background: rgba(255, 255, 255, 0.1);
          color: #ffffff;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 1.1rem;
          transition: background-color 0.22s var(--ease-out),
                      color 0.22s var(--ease-out),
                      transform 0.2s var(--ease-out);
        }
        @media (hover: hover) {
          .footer-social-bar a:hover {
            background-color: var(--color-accent);
            color: var(--color-primary);
            transform: translateY(-3px);
          }
        }
        .site-below-footer {
          background-color: var(--color-primary-dark);
          padding: 22px 0;
          border-top: 1px solid rgba(255, 255, 255, 0.08);
          font-size: 0.82rem;
          color: rgba(255, 255, 255, 0.78);
        }
        .below-footer-flex {
          display: flex;
          justify-content: space-between;
          align-items: center;
          flex-wrap: wrap;
          gap: 16px;
        }
        .footer-lgpd-badge {
          display: flex;
          align-items: center;
          flex-wrap: wrap;
          justify-content: center;
          gap: 8px;
        }
        .footer-badge-link {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          color: rgba(255, 255, 255, 0.9);
          font-weight: 500;
          transition: color 0.2s var(--ease-out);
        }
        @media (hover: hover) {
          .footer-badge-link:hover {
            color: var(--color-accent);
          }
        }
        .apexcode-credits a {
          color: var(--color-accent);
        }
        @media (hover: hover) {
          .apexcode-credits a:hover {
            text-decoration: underline;
          }
        }
        @media (max-width: 900px) {
          .footer-main-grid {
            grid-template-columns: 1fr;
            gap: 35px;
          }
          .below-footer-flex {
            flex-direction: column;
            text-align: center;
          }
        }
      `}</style>
    </footer>
  );
};
