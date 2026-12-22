import { readFileSync } from 'node:fs';
import type { Modelo } from '../comum/modelo.ts';
import { Backlog, conferirBacklog, conferirFluxo, conferirLacunas, conferirMensagens, Fluxo, Lacunas, Mensagens } from './esquemas.ts';
import { rodarEtapa } from './etapa.ts';
import { exigirLimpo, prepararRetornos } from './limpar.ts';
import type { Retorno } from './limpar.ts';

const ler = (arquivo: string) => readFileSync(new URL(arquivo, import.meta.url), 'utf8').replaceAll('\r\n', '\n');

export type Cadeia = Awaited<ReturnType<typeof rodarCadeia>>;

/** Do briefing ao backlog. A limpeza roda antes, e nenhum texto de morador chega ao modelo sem passar pela barreira. */
export async function rodarCadeia(modelo: Modelo) {
  const moradores: string[] = JSON.parse(ler('dados/moradores.json'));
  const brutos: Retorno[] = JSON.parse(ler('dados/retornos-brutos.json'));
  const briefing = ler('briefing.md').split('\n').find((linha) => linha.startsWith('> '))!.slice(2);

  const retornos = prepararRetornos(brutos, moradores);
  const textoDosRetornos = retornos.limpos.map(({ id, texto }) => `${id}: ${texto}`).join('\n');
  exigirLimpo(`${briefing}\n${textoDosRetornos}`, moradores);

  const lacunas = await rodarEtapa(modelo, '1-lacunas.md', { briefing }, Lacunas, conferirLacunas);
  const semResposta = lacunas.saida.lacunas.filter(({ impacto }) => impacto === 'alto').map(({ pergunta }) => `- ${pergunta}`).join('\n');
  const fluxo = await rodarEtapa(modelo, '2-fluxo.md', { briefing, lacunas: semResposta }, Fluxo, conferirFluxo);

  const falhas = [
    ...fluxo.saida.passos.filter(({ tipo }) => tipo === 'falha').map(({ texto }) => texto),
    ...lacunas.saida.casos.filter(({ estado }) => estado === 'erro').map(({ situacao }) => situacao),
  ].slice(0, 8).map((texto, i) => ({ codigo: `F${i + 1}`, texto }));
  const mensagens = await rodarEtapa(modelo, '3-mensagens.md', { falhas: falhas.map(({ codigo, texto }) => `${codigo}: ${texto}`).join('\n') }, Mensagens,
    (saida) => conferirMensagens(saida, falhas.map(({ codigo }) => codigo)));

  const backlog = await rodarEtapa(modelo, '4-backlog.md', { retornos: textoDosRetornos }, Backlog,
    (saida) => conferirBacklog(saida, retornos.limpos.map(({ id }) => id)));

  return { retornos, lacunas, fluxo, falhas, mensagens, backlog: { ...backlog, prioridade: priorizar(backlog.saida) } };
}

/** Impacto vezes quantos moradores pediram, dividido pelo esforço. Mensagem repetida da mesma pessoa conta uma vez. */
export function priorizar({ itens }: Backlog) {
  return itens
    .map(({ titulo, historia, retornos, impacto, esforco }) => {
      const pessoas = new Set(retornos).size;
      return { titulo, historia, retornos, impacto, esforco, pontos: Math.round((impacto * pessoas * 10) / esforco) / 10 };
    })
    .sort((a, b) => b.pontos - a.pontos);
}

export function desenharFluxo({ passos, ligacoes }: Fluxo): string {
  const numero = new Map(passos.map(({ id }, i) => [id, `p${i + 1}`]));
  // Aspas e sinais do texto do modelo quebrariam o desenho.
  const seguro = (texto: string) => texto.replace(/["<>|[\]{}#;]/g, ' ').trim();
  const forma = { inicio: ['(["', '"])'], fim: ['(["', '"])'], acao: ['["', '"]'], decisao: ['{"', '"}'], falha: ['[/"', '"/]'] } as const;
  return [
    'flowchart TD',
    ...passos.map(({ id, tipo, texto }) => `  ${numero.get(id)}${forma[tipo][0]}${seguro(texto)}${forma[tipo][1]}`),
    ...ligacoes.filter(({ de, para }) => numero.has(de) && numero.has(para))
      .map(({ de, para, quando }) => `  ${numero.get(de)} -->${quando.trim() ? `|"${seguro(quando)}"|` : ''} ${numero.get(para)}`),
  ].join('\n');
}
