import { Folha } from './Folha.tsx';

/** Os endereços usam o mesmo nome da barra do navegador, para o cookie da entrada valer nas duas portas. */
const endereco = (porta: number) => `http://${location.hostname}:${porta}/`;
const TIRAS = 7;
const TIRA_LEVADA = 4;

export function Cartaz({ className }: { className: string }) {
  return (
    <Folha titulo="Aviso principal" solta className={`flex flex-col ${className}`}>
      <h1 className="font-cartaz text-[clamp(2.2rem,6vw,4.5rem)] leading-[1.02] tracking-tight">Quebrou alguma coisa no prédio? Avise aqui.</h1>
      <p className="mt-5 max-w-prose text-lg">Bilhete na portaria se perde. No Zelo, cada pedido tem um número e fica na fila até o zelador concluir.</p>
      <p className="my-8 flex flex-wrap items-center gap-x-6 gap-y-3 text-lg">
        <a href={endereco(4233)} className="bg-tinta px-5 py-3 font-bold text-white hover:underline">Abrir o quadro de pedidos</a>
        <a href={endereco(4232)} className="font-bold underline underline-offset-4">Entrar no Zelo</a>
      </p>
      <div aria-hidden="true" className="-mx-6 mt-auto flex h-36 border-t border-dashed border-fraco">
        {Array.from({ length: TIRAS }, (_, i) => (
          <span key={i} className={`flex flex-1 items-center justify-center border-r border-dashed border-fraco text-sm font-bold [writing-mode:vertical-rl] last:border-0 ${i === TIRA_LEVADA ? 'feltro text-transparent' : ''}`}>
            Zelo, porta 4233
          </span>
        ))}
      </div>
    </Folha>
  );
}
