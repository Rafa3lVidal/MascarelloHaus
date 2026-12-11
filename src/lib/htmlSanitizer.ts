/**
 * Sanitizador HTML baseado em allowlist usando DOMParser nativo do navegador.
 * Remove scripts, iframes, objetos embutidos, manipuladores de eventos (on*),
 * esquemas perigosos (javascript:, vbscript:, data:text/html) e atributos não autorizados.
 */

const ALLOWED_TAGS = new Set([
  'p',
  'br',
  'hr',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'strong',
  'b',
  'em',
  'i',
  'u',
  's',
  'small',
  'mark',
  'blockquote',
  'ul',
  'ol',
  'li',
  'a',
  'table',
  'thead',
  'tbody',
  'tfoot',
  'tr',
  'th',
  'td',
  'code',
  'pre',
  'span',
  'div',
  'section',
  'article',
  'sup',
  'sub',
]);

const FORBIDDEN_WITH_CONTENT = new Set([
  'script',
  'style',
  'iframe',
  'object',
  'embed',
  'applet',
  'svg',
  'math',
  'form',
  'input',
  'button',
  'textarea',
  'select',
  'link',
  'meta',
  'base',
  'noscript',
]);

const ALLOWED_ATTRS_BY_TAG: Record<string, Set<string>> = {
  a: new Set(['href', 'title', 'target', 'rel']),
  th: new Set(['colspan', 'rowspan', 'scope']),
  td: new Set(['colspan', 'rowspan']),
  div: new Set(['class']),
  span: new Set(['class']),
  p: new Set(['class']),
  table: new Set(['class']),
  ul: new Set(['class']),
  ol: new Set(['class']),
};

function isSafeHref(rawHref: string): boolean {
  const cleaned = rawHref.trim().toLowerCase().replace(/[\u0000-\u001F\u007F\s]+/g, '');
  if (!cleaned) return false;
  if (cleaned.startsWith('/') || cleaned.startsWith('#')) return true;
  return (
    cleaned.startsWith('https://') ||
    cleaned.startsWith('http://') ||
    cleaned.startsWith('mailto:') ||
    cleaned.startsWith('tel:')
  );
}

/**
 * Sanitiza conteúdo HTML para exibição segura em documentos legais, páginas e artigos.
 */
export function sanitizeRichHtml(dirtyHtml: string): string {
  if (!dirtyHtml || typeof dirtyHtml !== 'string') return '';

  // Fallback seguro caso executado fora do browser (SSR / Node)
  if (typeof window === 'undefined' || typeof DOMParser === 'undefined') {
    return dirtyHtml
      .replace(/<(script|iframe|object|embed|style|svg|form|meta|link|base)\b[^<]*(?:(?!<\/\1>)<[^<]*)*<\/\1>/gi, '')
      .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
      .replace(/(?:javascript|vbscript|data\s*:\s*text\/html)\s*:/gi, '');
  }

  const parser = new DOMParser();
  const doc = parser.parseFromString(dirtyHtml, 'text/html');

  const sanitizeNode = (node: Node): void => {
    const children = Array.from(node.childNodes);
    for (const child of children) {
      if (child.nodeType === Node.COMMENT_NODE) {
        child.parentNode?.removeChild(child);
        continue;
      }

      if (child.nodeType !== Node.ELEMENT_NODE) {
        continue;
      }

      const el = child as Element;
      const tag = el.tagName.toLowerCase();

      if (FORBIDDEN_WITH_CONTENT.has(tag)) {
        el.parentNode?.removeChild(el);
        continue;
      }

      if (!ALLOWED_TAGS.has(tag)) {
        // Preserva o texto/filhos internos, mas remove a tag não autorizada
        sanitizeNode(el);
        while (el.firstChild) {
          el.parentNode?.insertBefore(el.firstChild, el);
        }
        el.parentNode?.removeChild(el);
        continue;
      }

      const allowedAttrs = ALLOWED_ATTRS_BY_TAG[tag] || new Set<string>();
      for (const attr of Array.from(el.attributes)) {
        const attrName = attr.name.toLowerCase();
        if (attrName.startsWith('on') || !allowedAttrs.has(attrName)) {
          el.removeAttribute(attr.name);
          continue;
        }
        if (attrName === 'href' && !isSafeHref(attr.value)) {
          el.removeAttribute(attr.name);
          continue;
        }
        if (attrName === 'target' && !['_blank', '_self'].includes(attr.value.toLowerCase())) {
          el.removeAttribute(attr.name);
          continue;
        }
        if (attrName === 'class') {
          const safeClass = attr.value.replace(/[^a-zA-Z0-9_\-\s]/g, '').trim();
          if (safeClass) {
            el.setAttribute('class', safeClass);
          } else {
            el.removeAttribute('class');
          }
        }
      }

      if (tag === 'a' && el.getAttribute('target') === '_blank') {
        el.setAttribute('rel', 'noopener noreferrer');
      }

      sanitizeNode(el);
    }
  };

  sanitizeNode(doc.body);
  return doc.body.innerHTML;
}
