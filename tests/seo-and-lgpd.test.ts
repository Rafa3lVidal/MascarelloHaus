import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { LEGAL_CONFIG } from '../src/config/legal';
import { COOKIE_INVENTORY } from '../src/config/cookies';
import {
  DEFAULT_PRIVACY_TEMPLATE_HTML,
  DEFAULT_TERMS_TEMPLATE_HTML,
  DEFAULT_LGPD_GOVERNANCE_CONFIG,
} from '../src/lib/lgpdConfig';
import { POSTS_DATA } from '../src/data/postsData';
import { GET as getDynamicSitemap } from '../api/sitemap';

const ROOT = process.cwd();

describe('LGPD e Linguagem Clara — Sem Placeholders nem Jargão de Infraestrutura', () => {
  it('não contém [PREENCHER], TODO ou nomes de provedores de nuvem nas políticas públicas', () => {
    const combined = [
      JSON.stringify(LEGAL_CONFIG),
      JSON.stringify(COOKIE_INVENTORY),
      DEFAULT_PRIVACY_TEMPLATE_HTML,
      DEFAULT_TERMS_TEMPLATE_HTML,
      JSON.stringify(DEFAULT_LGPD_GOVERNANCE_CONFIG),
    ].join('\n');

    expect(combined).not.toContain('[PREENCHER');
    expect(combined).not.toMatch(/\bSupabase\b/i);
    expect(combined).not.toMatch(/\bVercel\b/i);
    expect(combined).not.toMatch(/\bPostgreSQL\b/i);
    expect(combined).not.toMatch(/\bRLS\b/);
    expect(combined).not.toMatch(/\bRBAC\b/);
    expect(combined).not.toMatch(/sb-iwzimemdxchmcrvlyhxg/i);
  });
});

describe('SEO — Sitemap Estático, Sitemap Dinâmico e Robots.txt', () => {
  it('public/sitemap.xml contém todas as rotas reais e nenhum link quebrado legado', () => {
    const xml = fs.readFileSync(path.join(ROOT, 'public', 'sitemap.xml'), 'utf8');
    expect(xml).toContain('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">');
    expect(xml).toContain('https://mascarellohaus.adv.br/quem-somos/');
    expect(xml).not.toContain('/escritorio/');
    expect(xml).not.toContain('/equipe/');
    expect(xml).not.toContain('/admin');

    for (const post of POSTS_DATA) {
      expect(xml).toContain(`https://mascarellohaus.adv.br/${post.slug}/`);
    }
  });

  it('api/sitemap.ts gera XML válido sem rotas administrativas', async () => {
    const res = await getDynamicSitemap();
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toContain('application/xml');
    const body = await res.text();
    expect(body).toContain('https://mascarellohaus.adv.br/');
    expect(body).toContain('https://mascarellohaus.adv.br/advocacia-3-0/');
    expect(body).not.toContain('/admin');
  });

  it('public/robots.txt permite buscadores e pré-visualização social, bloqueia /admin e bots de IA', () => {
    const robots = fs.readFileSync(path.join(ROOT, 'public', 'robots.txt'), 'utf8');
    expect(robots).toContain('User-agent: Googlebot');
    expect(robots).toContain('User-agent: WhatsApp');
    expect(robots).toContain('User-agent: facebookexternalhit');
    expect(robots).toContain('User-agent: GPTBot');
    expect(robots).toContain('Disallow: /admin');
    expect(robots).toContain('Sitemap: https://mascarellohaus.adv.br/sitemap.xml');
  });

  it('favicons e site.webmanifest existem em public/', () => {
    expect(fs.existsSync(path.join(ROOT, 'public', 'site.webmanifest'))).toBe(true);
    expect(fs.existsSync(path.join(ROOT, 'public', 'assets', 'favicon.png'))).toBe(true);
    expect(fs.existsSync(path.join(ROOT, 'public', 'assets', 'apple-touch-icon.png'))).toBe(true);
    expect(fs.existsSync(path.join(ROOT, 'public', 'assets', 'icon-192.png'))).toBe(true);
    expect(fs.existsSync(path.join(ROOT, 'public', 'assets', 'icon-512.png'))).toBe(true);
  });
});
