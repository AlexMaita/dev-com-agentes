import type { ReactNode } from 'react';

/** Folha presa no quadro. "solta" tira a margem de baixo, para as tiras irem até a borda. O papel é claro nos dois temas, então os controles também são. */
export function Folha({ titulo, amarela = false, solta = false, className = '', children }: { titulo: string; amarela?: boolean; solta?: boolean; className?: string; children: ReactNode }) {
  return (
    <section aria-label={titulo} className={`relative ${amarela ? 'bg-amarelo' : 'bg-papel'} px-6 pt-9 ${solta ? '' : 'pb-6'} ${className}`}>
      <span aria-hidden="true" className="absolute top-3 left-1/2 size-3.5 -translate-x-1/2 rounded-full bg-vermelho" />
      {children}
    </section>
  );
}
