import { createClient } from '@supabase/supabase-js';

const BASE_URL = 'https://mascarellohaus.adv.br';

const STATIC_ROUTES: Array<{ path: string; changefreq: string; priority: string }> = [
  { path: '/', changefreq: 'weekly', priority: '1.0' },
  { path: '/quem-somos/', changefreq: 'monthly', priority: '0.8' },
  { path: '/areas-de-atuacao/', changefreq: 'monthly', priority: '0.9' },
  { path: '/direito-civil-e-empresarial/', changefreq: 'monthly', priority: '0.8' },
  { path: '/direito-previdenciario/', changefreq: 'monthly', priority: '0.8' },
  { path: '/direito-do-trabalho/', changefreq: 'monthly', priority: '0.8' },
  { path: '/protecao-de-dados-lgpd/', changefreq: 'monthly', priority: '0.8' },
  { path: '/direito-digital-e-tecnologia/', changefreq: 'monthly', priority: '0.8' },
  { path: '/compliance/', changefreq: 'monthly', priority: '0.8' },
  { path: '/artigos-e-publicacoes/', changefreq: 'weekly', priority: '0.9' },
  { path: '/contato/', changefreq: 'monthly', priority: '0.8' },
  { path: '/central-de-protecao-de-dados/', changefreq: 'monthly', priority: '0.7' },
  { path: '/codigo-de-conduta/', changefreq: 'monthly', priority: '0.7' },
  { path: '/canal-de-denuncias/', changefreq: 'monthly', priority: '0.7' },
  { path: '/questionario-de-conformidade/', changefreq: 'monthly', priority: '0.7' },
];

const FALLBACK_POST_SLUGS = [
  'cartilha-orientacoes-sobre-incidentes-de-seguranca',
  'cartilha-lgpd-introducao-a-protecao-dos-dados-pessoais-e-a-lgpd',
  'cartilha-phishing-o-famoso-e-malicioso-clique-aqui',
  'publicacoes-diario-catarinense',
  'aprovado-ou-inscrito-em-concurso-publico-conheca-seus-direitos',
  'dicas-sobre-o-plano-de-aposentadoria',
  'ebook-regras-de-funcionamento-portarias-223-e-244',
  'ebook-programa-emergencial-de-suporte-a-empregos-mp-944',
  'ebook-medidas-trabalhistas-mp-927',
  'ebook-auxilio-emergencial-mp-936',
  'advocacia-3-0',
];

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export async function GET(): Promise<Response> {
  const today = new Date().toISOString().slice(0, 10);
  const postEntries = new Map<string, string>();

  for (const slug of FALLBACK_POST_SLUGS) {
    postEntries.set(slug, today);
  }

  const supabaseUrl = process.env.VITE_SUPABASE_URL;
  const supabaseAnonKey = process.env.VITE_SUPABASE_ANON_KEY;

  if (supabaseUrl && supabaseAnonKey) {
    try {
      const supabase = createClient(supabaseUrl, supabaseAnonKey, {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
          detectSessionInUrl: false,
        },
      });

      const { data, error } = await supabase
        .from('posts')
        .select('slug, updated_at, published_at')
        .eq('status', 'published')
        .order('published_at', { ascending: false })
        .limit(500);

      if (!error && Array.isArray(data)) {
        for (const row of data) {
          const cleanSlug = String(row.slug || '').trim().replace(/^\/+|\/+$/g, '');
          if (!cleanSlug || cleanSlug.startsWith('admin')) continue;
          const dateStr = String(row.updated_at || row.published_at || today).slice(0, 10);
          postEntries.set(cleanSlug, /^\d{4}-\d{2}-\d{2}$/.test(dateStr) ? dateStr : today);
        }
      }
    } catch {
      // Fallback silencioso para lista estática de publicações
    }
  }

  const urls: string[] = [];

  for (const route of STATIC_ROUTES) {
    urls.push(
      `  <url>\n    <loc>${escapeXml(`${BASE_URL}${route.path}`)}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>${route.changefreq}</changefreq>\n    <priority>${route.priority}</priority>\n  </url>`
    );
  }

  for (const [slug, lastmod] of postEntries.entries()) {
    urls.push(
      `  <url>\n    <loc>${escapeXml(`${BASE_URL}/${slug}/`)}</loc>\n    <lastmod>${lastmod}</lastmod>\n    <changefreq>monthly</changefreq>\n    <priority>0.6</priority>\n  </url>`
    );
  }

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`;

  return new Response(xml, {
    status: 200,
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
