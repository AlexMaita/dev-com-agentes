import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import './globals.css';

export const metadata: Metadata = { title: { default: 'Zelo', template: '%s | Zelo' }, description: 'Entrada do Zelo, os pedidos de manutenção do Edifício Jatobá.' };

/** A página inteira é um crachá pendurado: cordão, furo e a folha com o conteúdo. */
export default function Moldura({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR">
      <body className="min-h-dvh bg-feltro text-tinta">
        <div aria-hidden="true" className="mx-auto h-14 w-3 bg-chave" />
        <main className="mx-auto w-[min(100%-2rem,26rem)] rounded-md bg-papel px-6 pt-4 pb-7">
          <div aria-hidden="true" className="mx-auto mb-5 h-3 w-16 rounded-full bg-feltro" />
          <p className="mb-5 flex items-center justify-between text-sm text-fraco">
            <span className="rounded-sm bg-chave px-2 text-base font-black text-[#13211a]">Zelo</span>
            Edifício Jatobá
          </p>
          {children}
        </main>
      </body>
    </html>
  );
}
