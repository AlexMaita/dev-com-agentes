import type { ClienteMcp } from '../comum/mcp.ts';
import type { Ferramenta, Mensagem, Modelo } from '../comum/modelo.ts';
import { avaliar } from './guarda.ts';
import type { Chamada, Decisao } from './guarda.ts';

const MAIOR_NUMERO_DE_VOLTAS = 12;
const texto = { type: 'string' };

export const FERRAMENTAS: Ferramenta[] = [
  { nome: 'abrir', descricao: 'Abre uma página e devolve o que há nela.', esquema: { type: 'object', properties: { url: texto }, required: ['url'] } },
  { nome: 'preencher', descricao: 'Escreve nos campos do formulário aberto.', esquema: { type: 'object', properties: { campos: { type: 'array', items: { type: 'object', properties: { alvo: texto, valor: texto }, required: ['alvo', 'valor'] } } }, required: ['campos'] } },
  { nome: 'clicar', descricao: 'Clica em um elemento da página aberta.', esquema: { type: 'object', properties: { alvo: texto }, required: ['alvo'] } },
  { nome: 'terminar', descricao: 'Encerra a tarefa com um resumo do que foi preenchido.', esquema: { type: 'object', properties: { resumo: texto }, required: ['resumo'] } },
];

export interface Passo { pedido: { nome: string; argumentos: unknown }; chamada: Chamada | null; decisao: Decisao; retratoAntes: string; resultado: string }

/** O modelo escolhe, a guarda decide e só então o navegador age. Para no "terminar" ou no limite de voltas. */
export async function navegar({ modelo, navegador, tarefa, paginas }: { modelo: Modelo; navegador: Pick<ClienteMcp, 'chamar'>; tarefa: string; paginas: string[] }) {
  const mensagens: Mensagem[] = [{ role: 'user', content: tarefa }];
  const passos: Passo[] = [];
  let retrato = '';

  for (let volta = 0; volta < MAIOR_NUMERO_DE_VOLTAS; volta++) {
    const { texto: fala, chamadas: [escolhida] } = await modelo({ mensagens: semPaginasAntigas(mensagens), ferramentas: FERRAMENTAS, maximo: 500 });
    if (!escolhida) return { passos, retrato, resumo: fala, terminou: false };

    const { name: nome, arguments: crus } = escolhida.function;
    const argumentos = lerArgumentos(crus);
    if (nome === 'terminar') return { passos, retrato, resumo: String(argumentos.resumo ?? ''), terminou: true };

    const chamada = traduzir(nome, argumentos);
    const decisao = chamada ? avaliar(chamada, { paginas, retrato }) : { permitida: false, motivo: `A ferramenta "${nome}" não existe ou veio sem os dados.` };
    const passo: Passo = { pedido: { nome, argumentos }, chamada, decisao, retratoAntes: retrato, resultado: `Recusado: ${decisao.motivo}` };
    if (chamada && decisao.permitida) {
      const { texto: resposta, erro } = await navegador.chamar(chamada.nome, chamada.argumentos);
      if (!erro) retrato = lerRetrato((await navegador.chamar('browser_snapshot')).texto);
      passo.resultado = erro ? `A ação não funcionou: ${resposta.slice(0, 300)}` : retrato;
    }
    passos.push(passo);
    mensagens.push(
      { role: 'assistant', content: fala, tool_calls: [escolhida] },
      { role: 'tool', content: passo.resultado, tool_call_id: escolhida.id },
    );
  }
  return { passos, retrato, resumo: 'Parou no limite de voltas.', terminou: false };
}

function traduzir(nome: string, argumentos: Record<string, unknown>): Chamada | null {
  if (nome === 'abrir') return { nome: 'browser_navigate', argumentos: { url: argumentos.url } };
  if (nome === 'clicar') return { nome: 'browser_click', argumentos: { target: argumentos.alvo } };
  if (nome === 'preencher' && Array.isArray(argumentos.campos)) {
    const fields = argumentos.campos.map(({ alvo, valor }: { alvo: string; valor: string }) => ({ target: alvo, name: alvo, type: 'textbox', value: String(valor ?? '') }));
    return { nome: 'browser_fill_form', argumentos: { fields } };
  }
  return null;
}

function lerArgumentos(crus: string): Record<string, unknown> {
  try {
    const lidos: unknown = JSON.parse(crus);
    return typeof lidos === 'object' && lidos !== null ? lidos as Record<string, unknown> : {};
  } catch {
    return {};
  }
}

/** Só a árvore da página, sem os avisos do servidor nem marcas que não ajudam o modelo. */
export function lerRetrato(resposta: string) {
  const [, arvore = ''] = resposta.match(/```yaml\n([\s\S]*?)\n```/) ?? [];
  return arvore.replace(/ \[(?:cursor=pointer|active)\]/g, '');
}

/** Ficam no histórico as duas últimas páginas, a que tem o dado e a que tem o formulário. A janela do modelo é curta. */
function semPaginasAntigas(mensagens: Mensagem[]): Mensagem[] {
  const paginas = mensagens.filter(({ role, content }) => role === 'tool' && content.length > 300);
  const antigas = new Set(paginas.slice(0, -2));
  return mensagens.map((mensagem) => (antigas.has(mensagem) ? { ...mensagem, content: '(página já vista, retirada para economizar espaço)' } : mensagem));
}
