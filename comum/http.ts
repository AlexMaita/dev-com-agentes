import type { IncomingMessage, ServerResponse } from 'node:http';

/** Erro que vira resposta HTTP. A mensagem é para a pessoa e diz o que fazer. */
export class Recusa extends Error {
  readonly status: number;
  readonly codigo: string;

  constructor(status: number, codigo: string, mensagem: string) {
    super(mensagem);
    this.status = status;
    this.codigo = codigo;
  }
}

/** Outra página aberta no navegador também alcança o endereço local. Só a própria página pode usar o servidor. */
export function exigirMesmaOrigem({ headers }: IncomingMessage) {
  const local = /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(headers.host ?? '');
  if (!local || (headers.origin && headers.origin !== `http://${headers.host}`)) {
    throw new Recusa(403, 'origem_recusada', 'Use o endereço mostrado no terminal, neste computador.');
  }
}

export async function lerJson(requisicao: IncomingMessage, maximo: number): Promise<unknown> {
  const partes: Buffer[] = [];
  let tamanho = 0;
  // Sem isto, parar no meio derruba a conexão e quem enviou não chega a ler o motivo.
  for await (const parte of requisicao.iterator({ destroyOnReturn: false }) as AsyncIterable<Buffer>) {
    tamanho += parte.length;
    if (tamanho > maximo) throw new Recusa(413, 'corpo_grande', `O corpo passa de ${maximo / 1000} kB. Envie menos texto.`);
    partes.push(parte);
  }
  try {
    return JSON.parse(Buffer.concat(partes).toString('utf8'));
  } catch {
    throw new Recusa(400, 'corpo_invalido', 'O corpo precisa ser um JSON.');
  }
}

export function responderJson(resposta: ServerResponse, status: number, corpo: unknown) {
  resposta.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
  resposta.end(JSON.stringify(corpo));
}
