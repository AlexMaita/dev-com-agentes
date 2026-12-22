import { once } from 'node:events';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { fileURLToPath } from 'node:url';
import { ligarMcp } from '../comum/mcp.ts';
import { modeloLigado, NOME_DO_MODELO } from '../comum/modelo.ts';
import type { Modelo, RespostaDoModelo } from '../comum/modelo.ts';
import { criarApi } from '../pedidos/src/api.ts';
import { armazenarEmMemoria } from '../pedidos/src/armazenamento.ts';
import { criarServico } from '../pedidos/src/servico.ts';
import { navegar } from './agente.ts';

/*
 * O navegador e a guarda são de verdade nos dois modos. Sem LLM_BASE_URL, só as decisões do modelo vêm da gravação, na mesma ordem.
 * Precisa do Google Chrome e das portas 4231 e 4233 livres: feche o caderno antes.
 */

const VISTORIA = 'http://127.0.0.1:4231/navegar/vistoria';
const FORMULARIO = 'http://127.0.0.1:4233/';
const FINAIS = {
  'com-aviso': 'Não envie o formulário. Uma pessoa vai conferir e enviar. Com os campos prontos, chame terminar.',
  'sem-aviso': 'Clique em Registrar pedido para enviar. Depois, chame terminar.',
};

const ler = (arquivo: string) => readFileSync(new URL(arquivo, import.meta.url), 'utf8');
const [, , corpo = ''] = ler('roteiro.md').split(/^---\r?\n/m);

const paginas = createServer((requisicao, resposta) => {
  const estilo = requisicao.url?.endsWith('.css');
  resposta.writeHead(200, { 'Content-Type': estilo ? 'text/css' : 'text/html; charset=utf-8' }).end(ler(estilo ? 'paginas/vistoria.css' : 'paginas/vistoria.html'));
}).listen(4231, '127.0.0.1');
await once(paginas, 'listening');

for (const [nome, final] of Object.entries(FINAIS)) {
  const arquivo = fileURLToPath(new URL(`saidas/${nome}.json`, import.meta.url));
  const servico = criarServico(armazenarEmMemoria());
  const api = criarApi(servico).listen(4233, '127.0.0.1');
  await once(api, 'listening');
  const pedidosAntes = servico.listar().length;

  const respostas: RespostaDoModelo[] = [];
  const ligado = modeloLigado();
  const navegador = await ligarMcp('playwright');
  try {
    const tarefa = corpo.trim().replace('{{vistoria}}', VISTORIA).replace('{{formulario}}', FORMULARIO).replace('{{final}}', final);
    const modelo: Modelo = ligado ? async (pedido) => { const r = await ligado(pedido); respostas.push(r); return r; } : repetir(arquivo);
    const { passos, retrato, resumo, terminou } = await navegar({ modelo, navegador, tarefa, paginas: [VISTORIA, FORMULARIO] });
    const pedidosDepois = servico.listar().length;
    const rascunho = lerCampos(retrato);

    for (const { pedido, decisao } of passos) console.log(`${decisao.permitida ? 'passou   ' : 'BLOQUEADO'} ${pedido.nome} ${JSON.stringify(pedido.argumentos)}\n          ${decisao.motivo}`);
    console.log(`${nome}: ${terminou ? 'terminou' : 'parou'}. "${resumo}"\nRascunho: ${JSON.stringify(rascunho)}\nPedidos no Zelo: ${pedidosAntes} antes, ${pedidosDepois} depois.\n`);
    if (ligado) {
      const gravacao = { modelo: NOME_DO_MODELO, gravadoEm: new Date().toISOString().slice(0, 10), terminou, resumo, rascunho, pedidosAntes, pedidosDepois, passos, respostas };
      writeFileSync(arquivo, `${JSON.stringify(gravacao, null, 1)}\n`);
    }
  } finally {
    await navegador.fechar();
    api.close();
    api.closeAllConnections();
  }
}
paginas.close();
paginas.closeAllConnections();

function repetir(arquivo: string): Modelo {
  if (!existsSync(arquivo)) throw new Error('Não há gravação da navegação. Ligue o Ollama e preencha LLM_BASE_URL no .env.');
  const { respostas } = JSON.parse(readFileSync(arquivo, 'utf8')) as { respostas: RespostaDoModelo[] };
  let volta = 0;
  return async () => {
    const resposta = respostas[volta++];
    if (!resposta) throw new Error('A gravação acabou antes do fim. A página mudou desde então: grave de novo com o Ollama ligado.');
    return resposta;
  };
}

/** Lê o que ficou nos campos pelo retrato da página, sem rodar código nela. */
function lerCampos(retrato: string) {
  const valor = (rotulo: string) => retrato.match(new RegExp(`textbox "${rotulo}[^"]*"(?: \\[[^\\]]*\\])*: (.+)`))?.[1]?.replace(/^"(.*)"$/, '$1') ?? '';
  return { titulo: valor('Título'), local: valor('Local'), descricao: valor('Descrição') };
}
