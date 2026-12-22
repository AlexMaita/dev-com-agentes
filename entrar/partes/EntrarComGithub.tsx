'use client';

import { cliente } from '../lib/cliente';

/** Só aparece com GITHUB_CLIENT_ID e GITHUB_CLIENT_SECRET preenchidos. Não foi testado com uma conta de verdade. */
export function EntrarComGithub() {
  return (
    <button onClick={() => cliente.signIn.social({ provider: 'github', callbackURL: '/painel' })} className="mt-3 w-full rounded-sm border-2 border-fraco px-4 py-2 font-bold">
      Entrar com o GitHub
    </button>
  );
}
