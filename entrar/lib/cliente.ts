import { createAuthClient } from 'better-auth/react';

export const cliente = createAuthClient();

const MENSAGENS: Record<string, string> = {
  INVALID_EMAIL_OR_PASSWORD: 'E-mail e senha não combinam. Confira os dois e tente de novo.',
  INVALID_EMAIL: 'Escreva o e-mail completo, como nome@exemplo.com.',
  PASSWORD_TOO_SHORT: 'Use uma senha com pelo menos 10 caracteres.',
  PASSWORD_TOO_LONG: 'Use uma senha com até 128 caracteres.',
  USER_ALREADY_EXISTS: 'Este e-mail já tem cadastro. Use a página de entrada.',
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: 'Este e-mail já tem cadastro. Use a página de entrada.',
};

/** Traduz o erro do Better Auth. O texto original vem em inglês e não diz o que fazer. */
export function explicar({ code, status }: { code?: string; status: number }) {
  if (status === 429) return 'Foram muitas tentativas seguidas. Espere 10 segundos e tente de novo.';
  return (code && MENSAGENS[code]) || 'Não deu para continuar agora. Tente de novo em alguns instantes.';
}
