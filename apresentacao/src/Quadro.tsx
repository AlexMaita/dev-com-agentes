import { Cartaz } from './Cartaz.tsx';
import { Folha } from './Folha.tsx';
import { Perigo } from './Perigo.tsx';

const PASSOS = [
  ['Você registra', 'Diga o que quebrou e onde. O pedido ganha um número.'],
  ['O zelador vê a fila', 'Só os abertos, com o mais novo em cima.'],
  ['O pedido é concluído', 'A data fica guardada, e o número nunca é usado de novo.'],
];
const NAO_FAZ = ['Não chama bombeiro nem empresa de elevador.', 'Não guarda foto.', 'Não avisa por mensagem quando termina.', 'Não atende outro prédio.'];

export function Quadro() {
  return (
    <div className="mx-auto max-w-6xl p-3 sm:p-6">
      <div className="border-8 border-aluminio feltro">
        <p className="bg-aluminio px-4 py-1.5 text-center font-bold text-letreiro">Edifício Jatobá, quadro de avisos</p>
        {/* No celular, o perigo vem logo depois do cartaz. No computador, vira a faixa de baixo. */}
        <main className="grid gap-6 p-4 sm:p-8 md:grid-cols-2 lg:grid-cols-3">
          <Cartaz className="md:col-span-2 lg:row-span-2" />
          <Perigo className="md:order-last md:col-span-2 lg:col-span-3" />
          <Folha titulo="Como funciona">
            <h2 className="font-cartaz text-xl">Como funciona</h2>
            <ol className="mt-3 grid gap-3">
              {PASSOS.map(([nome, texto], i) => (
                <li key={nome} className="grid grid-cols-[2rem_1fr]">
                  <span aria-hidden="true" className="font-cartaz text-xl leading-6">{i + 1}</span>
                  <p><strong className="block">{nome}</strong>{texto}</p>
                </li>
              ))}
            </ol>
          </Folha>
          <Folha titulo="O que o Zelo não faz">
            <h2 className="font-cartaz text-xl">O que o Zelo não faz</h2>
            <ul className="mt-3 grid list-disc gap-1.5 pl-5">{NAO_FAZ.map((texto) => <li key={texto}>{texto}</li>)}</ul>
          </Folha>
        </main>
      </div>
      <p className="px-2 pt-4 text-center text-sm text-letreiro">Prédio e pessoas são fictícios. Projeto de estudo.</p>
    </div>
  );
}
