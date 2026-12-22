import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { exigirMesmaOrigem, lerJson, Recusa, responderJson } from '../../comum/http.ts';
import { PedidoInexistente, PedidoRecusado } from './pedido.ts';
import type { Servico } from './servico.ts';

const MAIOR_CORPO = 10_000;
const PAGINA: Record<string, [arquivo: string, tipo: string]> = {
  '/': ['index.html', 'text/html'],
  '/quadro.css': ['quadro.css', 'text/css'],
  '/quadro.js': ['quadro.js', 'text/javascript'],
  '/icone.svg': ['icone.svg', 'image/svg+xml'],
};

/** `quemPodeEmoldurar` lista os endereços que podem mostrar a página dentro de um quadro (iframe). */
export function criarApi(servico: Servico, { quemPodeEmoldurar = [] as string[] } = {}) {
  const politica = `default-src 'self'; frame-ancestors ${['\'self\'', ...quemPodeEmoldurar].join(' ')}`;

  async function atender(requisicao: IncomingMessage, resposta: ServerResponse) {
    exigirMesmaOrigem(requisicao);
    const { pathname, searchParams } = new URL(requisicao.url ?? '/', 'http://localhost');
    const { method } = requisicao;

    if (method === 'GET' && Object.hasOwn(PAGINA, pathname)) {
      const [arquivo, tipo] = PAGINA[pathname]!;
      resposta.writeHead(200, { 'Content-Type': `${tipo}; charset=utf-8`, 'Content-Security-Policy': politica, 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'no-store' });
      resposta.end(readFileSync(new URL(`../web/${arquivo}`, import.meta.url)));
      return;
    }
    if (pathname === '/pedidos') {
      if (method === 'GET') return responderJson(resposta, 200, servico.listar(searchParams.get('situacao') ?? undefined));
      if (method === 'POST') return responderJson(resposta, 201, servico.registrar(await lerJson(requisicao, MAIOR_CORPO)));
      throw new Recusa(405, 'metodo_recusado', 'Use GET ou POST em /pedidos.');
    }
    const [, numero, acao] = pathname.match(/^\/pedidos\/(\d{1,9})(\/conclusao)?$/) ?? [];
    if (numero && acao && method === 'POST') return responderJson(resposta, 200, servico.concluir(Number(numero)));
    if (numero && !acao && method === 'DELETE') {
      servico.remover(Number(numero));
      resposta.writeHead(204).end();
      return;
    }
    throw new Recusa(404, 'rota_inexistente', 'Este endereço não existe. Veja as chamadas aceitas no README.');
  }

  return createServer((requisicao, resposta) => {
    atender(requisicao, resposta).catch((erro: unknown) => {
      const { status, ...corpo } = traduzir(erro);
      responderJson(resposta, status, { erro: corpo });
    });
  });
}

function traduzir(erro: unknown) {
  if (erro instanceof Recusa) return { status: erro.status, codigo: erro.codigo, mensagem: erro.message };
  if (erro instanceof PedidoInexistente) return { status: 404, codigo: 'pedido_inexistente', mensagem: erro.message };
  if (erro instanceof PedidoRecusado) {
    const campos = Object.keys(erro.campos).length ? { campos: erro.campos } : {};
    return { status: 400, codigo: 'pedido_recusado', mensagem: erro.message, ...campos };
  }
  console.error(erro);
  return { status: 500, codigo: 'erro_interno', mensagem: 'Erro interno. A causa está no terminal.' };
}
