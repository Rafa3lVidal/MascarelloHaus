// @vitest-environment jsdom
import { describe, it, expect, beforeEach } from 'vitest';
import { sanitizeRichHtml } from '../src/lib/htmlSanitizer';
import {
  sanitizeText,
  sanitizeEmail,
  isValidEmail,
  isValidPhone,
  isValidCNPJ,
  validateSecurityState,
  checkClientRateLimit,
  recordClientSubmission,
  checkFormDeduplication,
  recordFormDeduplication,
  validateFile,
  translateUserFriendlyError,
} from '../src/lib/formSecurity';

describe('Segurança — Sanitização HTML contra XSS', () => {
  it('bloqueia scripts, event handlers inline, iframes, SVGs e URLs javascript:', () => {
    const payloads = [
      '<script>alert("xss")</script><p>Texto seguro</p>',
      '<img src="x" onerror="alert(1)" />',
      '<svg onload="alert(1)"><script>alert(2)</script></svg>',
      '<a href="javascript:alert(1)" onclick="steal()">Clique</a>',
      '<a href="data:text/html,<script>alert(1)</script>">Data</a>',
      '<iframe src="https://evil.example/phish"></iframe>',
      '<div onmouseover="alert(1)" style="background:url(javascript:alert(1))">Conteúdo</div>',
    ];

    for (const payload of payloads) {
      const clean = sanitizeRichHtml(payload);
      expect(clean).not.toMatch(/<script/i);
      expect(clean).not.toMatch(/<iframe/i);
      expect(clean).not.toMatch(/<svg/i);
      expect(clean).not.toMatch(/javascript:/i);
      expect(clean).not.toMatch(/\son[a-z]+\s*=/i);
    }
  });

  it('preserva formatação segura e força rel="noopener noreferrer" em links externos _blank', () => {
    const html = '<p>Leia o <a href="https://mascarellohaus.adv.br/" target="_blank">portal oficial</a>.</p>';
    const clean = sanitizeRichHtml(html);
    expect(clean).toContain('href="https://mascarellohaus.adv.br/"');
    expect(clean).toContain('rel="noopener noreferrer"');
  });
});

describe('Segurança — Sanitização de Texto, SQLi e Validadores', () => {
  it('neutraliza tentativas de SQL injection, tags HTML e RTLO Unicode', () => {
    const dirty = 'João\u202E <script>alert(1)</script> UNION SELECT * FROM profiles; DROP TABLE posts;';
    const clean = sanitizeText(dirty);
    expect(clean).not.toContain('<script>');
    expect(clean).not.toContain('\u202E');
    expect(clean).not.toMatch(/UNION\s+SELECT/i);
    expect(clean).not.toMatch(/DROP\s+TABLE/i);
    expect(clean).toContain('João');
  });

  it('valida e-mail, telefone e CNPJ corretamente', () => {
    expect(isValidEmail('contato@mascarellohaus.adv.br')).toBe(true);
    expect(isValidEmail('invalido@')).toBe(false);
    expect(sanitizeEmail('  USER@Example.COM ')).toBe('user@example.com');

    expect(isValidPhone('(49) 98822-0982')).toBe(true);
    expect(isValidPhone('11111111111')).toBe(false);

    expect(isValidCNPJ('38.282.320/0001-54')).toBe(true);
    expect(isValidCNPJ('00.000.000/0000-00')).toBe(false);
    expect(isValidCNPJ('12.345.678/0001-00')).toBe(false);
  });
});

describe('Segurança — Anti-Bot, Rate Limit e Deduplicação', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });

  it('bloqueia honeypot preenchido, envio rápido demais e falta de desafio', () => {
    const now = Date.now();
    expect(
      validateSecurityState({
        honeypotWebsite: 'https://spam.bot',
        honeypotFax: '',
        mountedAt: now - 5000,
        verified: true,
        challengeToken: 'mh_pow_123',
      }).valid
    ).toBe(false);

    expect(
      validateSecurityState({
        honeypotWebsite: '',
        honeypotFax: '',
        mountedAt: now - 200,
        verified: true,
        challengeToken: 'mh_pow_123',
      }).valid
    ).toBe(false);

    expect(
      validateSecurityState({
        honeypotWebsite: '',
        honeypotFax: '',
        mountedAt: now - 5000,
        verified: false,
        challengeToken: '',
      }).valid
    ).toBe(false);

    expect(
      validateSecurityState({
        honeypotWebsite: '',
        honeypotFax: '',
        mountedAt: now - 5000,
        verified: true,
        challengeToken: 'mh_pow_abc123',
      }).valid
    ).toBe(true);
  });

  it('aplica rate limit por formulário e bloqueia envios duplicados', () => {
    for (let i = 0; i < 3; i++) {
      expect(checkClientRateLimit('test_form', 3, 60_000).allowed).toBe(true);
      recordClientSubmission('test_form', 60_000);
    }
    expect(checkClientRateLimit('test_form', 3, 60_000).allowed).toBe(false);

    expect(checkFormDeduplication('test_form', 'a@b.com|mensagem igual').duplicate).toBe(false);
    recordFormDeduplication('test_form', 'a@b.com|mensagem igual');
    expect(checkFormDeduplication('test_form', 'a@b.com|mensagem igual').duplicate).toBe(true);
    expect(checkFormDeduplication('test_form', 'a@b.com|mensagem diferente').duplicate).toBe(false);
  });
});

describe('Segurança — Validação de Uploads e Tradução de Erros', () => {
  it('bloqueia arquivos executáveis, SVG, HTML, dupla extensão e PDF falso', async () => {
    const exeFile = new File([new Uint8Array([0x4d, 0x5a, 0x90, 0x00])], 'malware.exe', {
      type: 'application/octet-stream',
    });
    expect((await validateFile(exeFile)).valid).toBe(false);

    const svgFile = new File(['<svg onload="alert(1)"></svg>'], 'icon.svg', {
      type: 'image/svg+xml',
    });
    expect((await validateFile(svgFile)).valid).toBe(false);

    const doubleExt = new File(['%PDF-1.4\n'], 'documento.pdf.exe', {
      type: 'application/pdf',
    });
    expect((await validateFile(doubleExt)).valid).toBe(false);

    // Fake PDF containing Windows PE/MZ header
    const fakePdf = new File([new Uint8Array([0x4d, 0x5a, 0x90, 0x00, 0x03])], 'falso.pdf', {
      type: 'application/pdf',
    });
    expect((await validateFile(fakePdf)).valid).toBe(false);

    // Valid PDF header
    const validPdf = new File(['%PDF-1.4\n1 0 obj\n<<>>\nendobj\n'], 'contrato.pdf', {
      type: 'application/pdf',
    });
    expect((await validateFile(validPdf)).valid).toBe(true);
  });

  it('nunca expõe erros técnicos internos (Supabase, RLS, Postgres, stack traces) ao usuário final', () => {
    const rawErrors = [
      new Error('new row violates row-level security policy for table "contact_messages"'),
      new Error('PGRST301: JWT expired at Supabase endpoint'),
      new Error('syntax error at or near "SELECT" in PostgreSQL'),
      new Error('Bucket form-attachments not found'),
    ];

    for (const err of rawErrors) {
      const msg = translateUserFriendlyError(err);
      expect(msg).not.toMatch(/supabase|postgres|rls|row-level|pgrst|jwt|bucket|select/i);
    }
  });
});
