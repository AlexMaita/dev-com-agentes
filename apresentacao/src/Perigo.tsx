import { useState } from 'react';
import { Folha } from './Folha.tsx';

/** Mesmo conteúdo da referência da skill de triagem. Mudou lá, muda aqui. */
const PERIGOS = [
  { sinal: 'Cheiro de gás', faca: 'Não acenda luz nem fogo. Abra as janelas, saia e ligue de fora.', telefone: '193', quem: 'Bombeiros' },
  { sinal: 'Faísca, choque ou água na tomada', faca: 'Não toque. Afaste as pessoas e desligue o disjuntor geral se o caminho estiver seco.', telefone: '193', quem: 'Bombeiros' },
  { sinal: 'Alguém preso no elevador', faca: 'Fale com a pessoa pelo interfone. Não force a porta. Avise a portaria, que chama a empresa do elevador.', telefone: '193', quem: 'Bombeiros, se a pessoa passar mal' },
  { sinal: 'Algo caindo do alto', faca: 'Impeça a passagem embaixo e avise a portaria.', telefone: '199', quem: 'Defesa Civil' },
];

export function Perigo({ className }: { className: string }) {
  const [escolhido, escolher] = useState(0);
  const { faca, telefone, quem } = PERIGOS[escolhido]!;
  return (
    <Folha titulo="Se for perigoso" amarela className={className}>
      <h2 className="font-cartaz text-2xl">É perigoso? Não espere o zelador</h2>
      <div className="mt-4 grid gap-6 md:grid-cols-2">
        <fieldset>
          <legend className="mb-2 font-bold">O que está acontecendo?</legend>
          {PERIGOS.map(({ sinal }, i) => (
            <label key={sinal} className="flex min-h-11 cursor-pointer items-center gap-3">
              <input type="radio" name="perigo" checked={i === escolhido} onChange={() => escolher(i)} className="size-5 shrink-0 accent-tinta scheme-light" />
              {sinal}
            </label>
          ))}
        </fieldset>
        <div role="status">
          <p className="text-lg">{faca}</p>
          <p className="mt-3 flex items-baseline gap-3"><strong className="font-cartaz text-5xl">{telefone}</strong> {quem}</p>
        </div>
      </div>
    </Folha>
  );
}
