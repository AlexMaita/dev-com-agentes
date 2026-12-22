import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { triar } from '../.claude/skills/triagem-de-manutencao/scripts/triar.ts';
import { exigirMesmaOrigem, lerJson, Recusa, responderJson } from '../comum/http.ts';
import { limpar } from '../descoberta/limpar.ts';
import { lerCobertura } from '../especificacoes/cobertura.ts';
import { avaliar } from '../navegar/guarda.ts';
import type { Passo } from '../navegar/agente.ts';
import type { controlarEntrada } from './entrada.ts';
import { PAGINAS } from './paginas.ts';

const RAIZ = fileURLToPath(new URL('../', import.meta.url));
const TIPOS: Record<string, string> = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2' };
const MOLDURAS = [4231, 4232, 4233].flatMap((porta) => [`http://127.0.0.1:${porta}`, `http://localhost:${porta}`]).join(' ');
const MAIOR_TEXTO = 600;

const FIXOS: Record<string, string> = {
  '/': 'tela/web/index.html', '/caderno.css': 'tela/web/caderno.css', '/caderno.js': 'tela/web/caderno.js', '/vivas.js': 'tela/web/vivas.js', '/elementos.js': 'tela/web/elementos.js', '/icone.svg': 'tela/web/icone.svg',
  '/navegar/vistoria': 'navegar/paginas/vistoria.html', '/navegar/vistoria.css': 'navegar/paginas/vistoria.css',
};
const PAGINAS_DO_ROTEIRO = ['http://127.0.0.1:4231/navegar/vistoria', 'http://127.0.0.1:4233/'];

const ler = (arquivo: string) => readFileSync(join(RAIZ, arquivo));
const lerDados = (arquivo: string) => JSON.parse(ler(arquivo).toString('utf8'));

/** Só os arquivos citados nas páginas do caderno podem ser lidos pela tela. */
const ARTEFATOS = new Set(PAGINAS.flatMap(({ artefatos }) => artefatos.map(({ arquivo }) => arquivo)));

/** Arquivos que o build da apresentação gerou, pelo caminho exato. Nada é montado a partir do endereço pedido. */
function listarApresentacao(): Record<string, string> {
  const pasta = join(RAIZ, 'apresentacao/dist');
  if (!existsSync(pasta)) return {};
  const arquivos = readdirSync(pasta, { recursive: true, encoding: 'utf8' }).filter((nome) => extname(nome)).map((nome) => nome.replaceAll('\\', '/'));
  return { '/apresentacao/': 'apresentacao/dist/index.html', ...Object.fromEntries(arquivos.map((nome) => [`/apresentacao/${nome}`, `apresentacao/dist/${nome}`])) };
}

/** A gravação guarda o que o modelo pediu. A decisão mostrada é tomada agora, pelo código atual da guarda. */
function lerNavegacao() {
  return ['com-aviso', 'sem-aviso'].map((nome) => {
    const { passos, ...resto } = lerDados(`navegar/saidas/${nome}.json`) as { passos: Passo[] };
    return { nome, ...resto, passos: passos.map((passo) => ({ ...passo, decisao: passo.chamada ? avaliar(passo.chamada, { paginas: PAGINAS_DO_ROTEIRO, retrato: passo.retratoAntes }) : passo.decisao })) };
  });
}

function lerTexto(corpo: unknown): string {
  const texto = (corpo as { texto?: unknown } | null)?.texto;
  if (typeof texto !== 'string' || !texto.trim() || texto.length > MAIOR_TEXTO) throw new Recusa(400, 'texto_recusado', `Escreva um texto de até ${MAIOR_TEXTO} caracteres.`);
  return texto;
}

export function criarTela(entrada: ReturnType<typeof controlarEntrada>) {
  const apresentacao = listarApresentacao();
  const moradores: string[] = lerDados('descoberta/dados/moradores.json');

  const consultas: Record<string, () => unknown> = {
    '/dados': () => ({ paginas: PAGINAS, entrada: entrada.estado() }),
    '/entrada': () => entrada.estado(),
    '/cadeia': () => lerDados('descoberta/saidas/cadeia.json'),
    '/cobertura': lerCobertura,
    '/navegacao': lerNavegacao,
    '/medicao-da-skill': () => lerDados('testes/skill/medicao.json'),
  };
  const acoes: Record<string, (corpo: unknown) => unknown> = {
    '/limpar': (corpo) => limpar(lerTexto(corpo), moradores),
    '/triar': (corpo) => triar(lerTexto(corpo)),
    '/entrada/ligar': () => { void entrada.ligar(); return entrada.estado(); },
  };

  async function atender(requisicao: IncomingMessage, resposta: ServerResponse) {
    exigirMesmaOrigem(requisicao);
    const { pathname, searchParams } = new URL(requisicao.url ?? '/', 'http://localhost');
    if (requisicao.method === 'POST' && Object.hasOwn(acoes, pathname)) {
      return responderJson(resposta, 200, acoes[pathname]!(await lerJson(requisicao, 4_000)));
    }
    if (requisicao.method !== 'GET') throw new Recusa(405, 'metodo_recusado', 'Método não aceito.');
    if (Object.hasOwn(consultas, pathname)) return responderJson(resposta, 200, consultas[pathname]!());
    if (pathname === '/artefato') {
      const arquivo = searchParams.get('arquivo') ?? '';
      if (!ARTEFATOS.has(arquivo)) throw new Recusa(404, 'artefato_inexistente', 'Este arquivo não faz parte do caderno.');
      return enviar(resposta, arquivo, TIPOS[extname(arquivo)]?.startsWith('image/') ? TIPOS[extname(arquivo)]! : 'text/plain');
    }
    const fixo = Object.hasOwn(FIXOS, pathname) ? FIXOS[pathname] : Object.hasOwn(apresentacao, pathname) ? apresentacao[pathname] : undefined;
    if (!fixo) throw new Recusa(404, 'nao_encontrado', 'Página não encontrada.');
    enviar(resposta, fixo, TIPOS[extname(fixo)] ?? 'application/octet-stream');
  }

  return createServer((requisicao, resposta) => {
    atender(requisicao, resposta).catch((erro: unknown) => {
      if (!(erro instanceof Recusa)) console.error(erro);
      const recusa = erro instanceof Recusa ? erro : new Recusa(500, 'erro_interno', 'Erro interno. A causa está no terminal.');
      responderJson(resposta, recusa.status, { erro: { codigo: recusa.codigo, mensagem: recusa.message } });
    });
  });
}

function enviar(resposta: ServerResponse, arquivo: string, tipo: string) {
  const conteudo = ler(arquivo);
  resposta.writeHead(200, {
    'Content-Type': tipo.startsWith('text/') ? `${tipo}; charset=utf-8` : tipo,
    'Content-Security-Policy': `default-src 'self'; frame-src ${MOLDURAS}; frame-ancestors 'self'`,
    'X-Content-Type-Options': 'nosniff',
    'Cache-Control': 'no-store',
  });
  resposta.end(conteudo);
}
