import React, { useState, useEffect } from 'react';
import { fetchPostBySlug } from '../lib/postsService';
import { useParams, useLocation, Link } from 'react-router-dom';
import { SEO } from '../components/SEO';
import { StatusPage } from './StatusPage';
import { POSTS_DATA, Post } from '../data/postsData';
import { Calendar, Tag, ArrowLeft, Download, ExternalLink, MessageCircle, FileText, Share2, Check } from 'lucide-react';

export const PostIndividual: React.FC = () => {
  const { slug: paramSlug } = useParams<{ slug: string }>();
  const location = useLocation();

  // Normalize slug
  const rawPath = paramSlug || location.pathname.replace(/^\/|\/$/g, '').split('/').pop() || '';
  const currentSlug = rawPath.toLowerCase();

  const [post, setPost] = useState<Post | undefined>(() => POSTS_DATA.find((p) => p.slug === currentSlug));
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    const localMatch = POSTS_DATA.find((p) => p.slug === currentSlug);
    if (localMatch) setPost(localMatch);
    fetchPostBySlug(currentSlug).then((livePost) => {
      if (livePost) setPost(livePost);
    });
  }, [currentSlug]);

  if (!post) {
    return <StatusPage code={404} />;
  }

  // Related posts from same category or other posts
  const relatedPosts = POSTS_DATA
    .filter((p) => p.slug !== post.slug)
    .slice(0, 3);

  const handleShare = () => {
    if (navigator.share) {
      navigator.share({
        title: post.title,
        text: post.excerpt,
        url: window.location.href,
      }).catch(() => {});
    } else {
      navigator.clipboard.writeText(window.location.href);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    }
  };

  return (
    <div className="single-post-page">
      <SEO
        title={`${post.title} | Mascârello Haus Advocacia`}
        description={post.excerpt}
        canonical={`https://mascarellohaus.adv.br/${post.slug}/`}
        ogType="article"
        publishedTime={post.published_at}
        breadcrumbs={[
          { name: 'Início', url: '/' },
          { name: 'Artigos e Publicações', url: '/artigos-e-publicacoes/' },
          { name: post.title, url: `/${post.slug}/` },
        ]}
        jsonLd={{
          '@context': 'https://schema.org',
          '@type': 'BlogPosting',
          headline: post.title,
          description: post.excerpt,
          datePublished: post.published_at,
          dateModified: post.published_at,
          inLanguage: 'pt-BR',
          mainEntityOfPage: {
            '@type': 'WebPage',
            '@id': `https://mascarellohaus.adv.br/${post.slug}/`,
          },
          author: {
            '@type': 'Organization',
            name: 'Mascârello Haus Advocacia',
            url: 'https://mascarellohaus.adv.br/',
          },
          publisher: {
            '@type': 'Organization',
            name: 'Mascârello Haus Advocacia',
            logo: {
              '@type': 'ImageObject',
              url: 'https://mascarellohaus.adv.br/assets/logo2025.png',
            },
          },
          image: post.featured_image_url
            ? post.featured_image_url.startsWith('http')
              ? post.featured_image_url
              : `https://mascarellohaus.adv.br${post.featured_image_url}`
            : 'https://mascarellohaus.adv.br/assets/hero-slide-1.png',
        }}
      />

      {/* Header do Post */}
      <div className="page-header-banner">
        <div className="container" style={{ maxWidth: '900px' }}>
          <div className="post-header-meta">
            {post.category && (
              <span className="banner-badge">
                <Tag size={12} aria-hidden="true" /> {post.category.name}
              </span>
            )}
            <span className="tabular-nums" style={{ color: '#cbd5e0', fontSize: '0.9rem', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              <Calendar size={14} aria-hidden="true" />{' '}
              {new Date(post.published_at).toLocaleDateString('pt-BR')}
            </span>
          </div>
          <h1 className="banner-title" style={{ fontSize: '2.3rem', lineHeight: '1.25' }}>{post.title}</h1>
        </div>
      </div>

      <section className="section-padding bg-light">
        <div className="container" style={{ maxWidth: '900px' }}>
          <div className="post-top-bar">
            <Link to="/artigos-e-publicacoes/" className="back-link">
              <ArrowLeft size={16} aria-hidden="true" /> Voltar para Artigos e Publicações
            </Link>

            <button
              type="button"
              onClick={handleShare}
              className="share-btn"
              aria-label="Compartilhar link desta publicação"
            >
              {copiedLink ? <Check size={16} aria-hidden="true" /> : <Share2 size={16} aria-hidden="true" />}
              <span>{copiedLink ? 'Link copiado' : 'Compartilhar'}</span>
            </button>
          </div>

          <article className="post-content-container">
            {/* Seção de Download e Visualização de PDF */}
            {post.pdf_url && (
              <div className="material-access-box" style={{ marginTop: 0 }}>
                <div className="material-info-header">
                  <div className="material-icon" aria-hidden="true">
                    <FileText size={32} />
                  </div>
                  <div>
                    <h2 style={{ margin: '0 0 6px 0', fontSize: '1.35rem', color: 'var(--color-primary)' }}>
                      Material Completo Disponível para Download
                    </h2>
                    <p style={{ margin: 0, color: 'var(--color-text-muted)', fontSize: '0.92rem' }}>
                      Acesse a íntegra em formato digital PDF preparado pela equipe de especialistas.
                    </p>
                  </div>
                </div>

                <div className="material-actions">
                  <a
                    href={post.pdf_url}
                    download
                    className="btn btn-primary btn-download"
                  >
                    <Download size={18} aria-hidden="true" /> Baixar PDF Gratuito
                  </a>
                  <a
                    href={post.pdf_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-outline-post"
                  >
                    <ExternalLink size={16} aria-hidden="true" /> Visualizar no Navegador
                  </a>
                </div>

                {/* Pré-visualização do PDF incorporado */}
                <div className="pdf-embed-wrapper">
                  <iframe
                    src={`${post.pdf_url}#toolbar=1`}
                    title={post.title}
                    width="100%"
                    height="650px"
                    loading="lazy"
                    style={{ border: 'none', borderRadius: '6px' }}
                  />
                </div>
              </div>
            )}

            {/* Rodapé do Artigo */}
            <div className="post-footer-box">
              <h3 style={{ color: 'var(--color-primary)', fontSize: '1.25rem' }}>
                Mascârello Haus Advocacia
              </h3>
              <p style={{ marginTop: '8px', lineHeight: '1.6', color: '#4a5568' }}>
                Assessoria consultiva e estratégica em Direito Civil, Empresarial, LGPD, Compliance, Direito Digital e Previdenciário. Dúvidas sobre o conteúdo desta publicação?
              </p>
              <div className="footer-cta-buttons" style={{ marginTop: '20px', display: 'flex', flexWrap: 'wrap', gap: '14px' }}>
                <Link to="/contato/" className="btn btn-primary">
                  Fale com um Especialista
                </Link>
                <a
                  href={`https://wa.me/5549999281878?text=${encodeURIComponent(`Olá! Vi o material "${post.title}" no site e gostaria de conversar.`)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="whatsapp-btn"
                >
                  <MessageCircle size={18} aria-hidden="true" /> WhatsApp
                </a>
              </div>
            </div>
          </article>

          {/* Outras Publicações Relacionadas */}
          {relatedPosts.length > 0 && (
            <div className="related-section">
              <h2 style={{ fontSize: '1.4rem', color: 'var(--color-primary)', marginBottom: '20px' }}>
                Outros materiais recomendados
              </h2>
              <div className="related-grid">
                {relatedPosts.map((rp) => (
                  <Link key={rp.id} to={`/${rp.slug}/`} className="related-card">
                    <span className="related-cat">{rp.category.name}</span>
                    <h3 className="related-title">{rp.title}</h3>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      <style>{`
        .post-header-meta {
          display: flex;
          align-items: center;
          gap: 15px;
          margin-bottom: 14px;
        }
        .post-top-bar {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 24px;
        }
        .back-link {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          color: var(--color-accent);
          font-weight: 600;
          font-size: 0.92rem;
          text-decoration: none;
        }
        @media (hover: hover) {
          .back-link:hover {
            color: var(--color-primary);
          }
        }
        .share-btn {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          background: #ffffff;
          border: 1px solid #e2e8f0;
          padding: 7px 14px;
          border-radius: 6px;
          font-size: 0.85rem;
          font-weight: 500;
          color: var(--color-text-main);
          cursor: pointer;
          transition: background-color 0.2s var(--ease-out),
                      border-color 0.2s var(--ease-out),
                      color 0.2s var(--ease-out);
        }
        @media (hover: hover) {
          .share-btn:hover {
            background: #f1f5f9;
            border-color: var(--color-accent);
            color: var(--color-accent);
          }
        }
        .post-content-container {
          background: #ffffff;
          border: 1px solid #e2e8f0;
          border-radius: 8px;
          padding: 40px;
          box-shadow: 0 4px 20px rgba(0,0,0,0.03);
        }
        .material-access-box {
          background: #f8fafc;
          border: 1px solid #e2e8f0;
          border-radius: 8px;
          padding: 30px;
          margin: 0 0 35px 0;
        }
        .material-info-header {
          display: flex;
          align-items: center;
          gap: 16px;
          margin-bottom: 22px;
        }
        .material-icon {
          width: 56px;
          height: 56px;
          border-radius: 10px;
          background: rgba(203, 171, 122, 0.15);
          color: var(--color-accent);
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }
        .material-actions {
          display: flex;
          flex-wrap: wrap;
          gap: 14px;
          margin-bottom: 25px;
        }
        .btn-download {
          display: inline-flex;
          align-items: center;
          gap: 8px;
        }
        .btn-outline-post {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          background: #ffffff;
          border: 1px solid var(--color-primary);
          color: var(--color-primary);
          padding: 12px 24px;
          border-radius: 50px;
          font-family: var(--font-sans);
          font-size: 0.88rem;
          text-transform: uppercase;
          letter-spacing: 0.05em;
          font-weight: 500;
          text-decoration: none;
          transition: background-color 0.2s var(--ease-out), color 0.2s var(--ease-out);
        }
        @media (hover: hover) {
          .btn-outline-post:hover {
            background: var(--color-primary);
            color: #ffffff;
          }
        }
        .pdf-embed-wrapper {
          border: 1px solid #cbd5e0;
          border-radius: 8px;
          overflow: hidden;
          box-shadow: 0 4px 12px rgba(0,0,0,0.06);
        }
        .post-footer-box {
          margin-top: 40px;
          background: #ffffff;
          border: 1px solid #e2e8f0;
          border-left: 4px solid var(--color-accent);
          padding: 28px;
          border-radius: 6px;
        }
        .whatsapp-btn {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          background: #1da851;
          color: #ffffff;
          padding: 12px 24px;
          border-radius: 50px;
          font-weight: 600;
          font-size: 0.88rem;
          text-transform: uppercase;
          letter-spacing: 0.05em;
          text-decoration: none;
          transition: background-color 0.2s var(--ease-out), transform 0.16s var(--ease-out);
        }
        @media (hover: hover) {
          .whatsapp-btn:hover {
            background: #188c43;
            color: #ffffff;
          }
        }
        .related-section {
          margin-top: 50px;
        }
        .related-grid {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 20px;
        }
        .related-card {
          background: #ffffff;
          border: 1px solid #e2e8f0;
          border-radius: 6px;
          padding: 20px;
          text-decoration: none;
          transition: transform 0.22s var(--ease-out),
                      border-color 0.22s var(--ease-out),
                      box-shadow 0.22s var(--ease-out);
          display: flex;
          flex-direction: column;
        }
        @media (hover: hover) {
          .related-card:hover {
            transform: translateY(-3px);
            border-color: var(--color-accent);
            box-shadow: 0 6px 15px rgba(0,0,0,0.05);
          }
        }
        .related-cat {
          font-size: 0.75rem;
          color: var(--color-accent);
          font-weight: 700;
          text-transform: uppercase;
          margin-bottom: 8px;
        }
        .related-title {
          font-family: var(--font-serif);
          font-size: 1.05rem;
          color: var(--color-primary);
          margin: 0;
          line-height: 1.35;
        }
        @media (max-width: 768px) {
          .post-content-container {
            padding: 24px 18px;
          }
          .related-grid {
            grid-template-columns: 1fr;
          }
          .pdf-embed-wrapper iframe {
            height: 450px;
          }
        }
      `}</style>
    </div>
  );
};
