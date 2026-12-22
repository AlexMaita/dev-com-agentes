import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { armazenarEmArquivo, ArquivoEstragado } from './armazenamento.ts';
import { PedidoInexistente, PedidoRecusado } from './pedido.ts';
import type { Pedido } from './pedido.ts';
import { criarServico } from './servico.ts';

const AJUDA = `Uso:
  npm run zelo -- criar --titulo "Lâmpada queimada" --local "Garagem, vaga 12" [--descricao "Piscou e apagou"]
  npm run zelo -- listar [--situacao aberto|concluido]
  npm run zelo -- concluir <número>
  npm run zelo -- remover <número>

Com --json, a saída é só JSON. O arquivo fica em pedidos/.dados/pedidos.json ou em ZELO_ARQUIVO.`;

class UsoErrado extends Error {}

const linha = (p: Pedido) => `${String(p.numero).padStart(3)}  ${p.situacao.padEnd(9)}  ${p.titulo} (${p.local})`;

function executar(argumentos: string[]): { dados: unknown; texto: string } {
  const { values, positionals } = lerArgumentos(argumentos);
  const { json: _, ...campos } = values;
  const [comando, numero, ...sobra] = positionals;
  const arquivo = process.env.ZELO_ARQUIVO || fileURLToPath(new URL('../.dados/pedidos.json', import.meta.url));
  const servico = criarServico(armazenarEmArquivo(arquivo));
  if (sobra.length) throw new UsoErrado(`Sobrou texto no comando: ${sobra.join(' ')}. Use aspas em textos com espaço.`);

  switch (comando) {
    case 'criar': {
      const pedido = servico.registrar(campos);
      return { dados: pedido, texto: `Pedido ${pedido.numero} registrado.` };
    }
    case 'listar': {
      const pedidos = servico.listar(values.situacao);
      return { dados: pedidos, texto: pedidos.map(linha).join('\n') || 'Nenhum pedido.' };
    }
    case 'concluir': {
      const pedido = servico.concluir(lerNumero(numero));
      return { dados: pedido, texto: `Pedido ${pedido.numero} concluído em ${pedido.concluidoEm}.` };
    }
    case 'remover': {
      servico.remover(lerNumero(numero));
      return { dados: { removido: Number(numero) }, texto: `Pedido ${numero} removido.` };
    }
    default:
      throw new UsoErrado(comando ? `O comando "${comando}" não existe.` : 'Falta o comando.');
  }
}

function lerArgumentos(args: string[]) {
  const texto = { type: 'string' } as const;
  try {
    return parseArgs({ args, allowPositionals: true, options: { titulo: texto, local: texto, descricao: texto, situacao: texto, json: { type: 'boolean' } } });
  } catch (erro) {
    throw new UsoErrado((erro as Error).message);
  }
}

function lerNumero(texto = '') {
  if (!/^\d{1,9}$/.test(texto)) throw new UsoErrado('Diga o número do pedido, por exemplo: concluir 3.');
  return Number(texto);
}

try {
  const { dados, texto } = executar(process.argv.slice(2));
  console.log(process.argv.includes('--json') ? JSON.stringify(dados) : texto);
} catch (erro) {
  if (erro instanceof UsoErrado) {
    console.error(`${erro.message}\n\n${AJUDA}`);
    process.exitCode = 2;
  } else if (erro instanceof PedidoRecusado || erro instanceof PedidoInexistente || erro instanceof ArquivoEstragado) {
    const campos = erro instanceof PedidoRecusado ? Object.entries(erro.campos).map(([campo, motivo]) => `\n  ${campo}: ${motivo}`).join('') : '';
    console.error(erro.message + campos);
    process.exitCode = 1;
  } else {
    throw erro;
  }
}
