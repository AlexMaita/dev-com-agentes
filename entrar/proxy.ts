import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

const QUEM_PODE_EMOLDURAR = "'self' http://127.0.0.1:4231 http://localhost:4231";

/** Política de conteúdo com um número novo por visita, para o navegador só rodar os scripts que o Next pôs na página. */
export function proxy(requisicao: NextRequest) {
  const numero = Buffer.from(crypto.randomUUID()).toString('base64');
  const politica = [
    "default-src 'self'",
    `script-src 'self' 'nonce-${numero}' 'strict-dynamic'`,
    `style-src 'self' 'nonce-${numero}'`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    `frame-ancestors ${QUEM_PODE_EMOLDURAR}`,
  ].join('; ');

  const cabecalhos = new Headers(requisicao.headers);
  cabecalhos.set('Content-Security-Policy', politica);
  const resposta = NextResponse.next({ request: { headers: cabecalhos } });
  resposta.headers.set('Content-Security-Policy', politica);
  resposta.headers.set('X-Content-Type-Options', 'nosniff');
  return resposta;
}

export const config = { matcher: ['/((?!api|_next/static|icone.svg).*)'] };
