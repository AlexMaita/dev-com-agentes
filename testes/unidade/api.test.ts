import assert from 'node:assert/strict';
import { once } from 'node:events';
import { request } from 'node:http';
import type { AddressInfo } from 'node:net';
import { test } from 'node:test';
import type { TestContext } from 'node:test';
import { criarApi } from '../../pedidos/src/api.ts';
import { armazenarEmMemoria } from '../../pedidos/src/armazenamento.ts';
import { criarServico } from '../../pedidos/src/servico.ts';

const LAMPADA = { titulo: 'Lâmpada queimada', local: 'Garagem, vaga 12' };

async function ligar(t: TestContext) {
  const api = criarApi(criarServico(armazenarEmMemoria())).listen(0, '127.0.0.1');
  await once(api, 'listening');
  t.after(() => api.close());
  const { port } = api.address() as AddressInfo;
  const chamar = async (metodo: string, caminho: string, corpo?: unknown, cabecalhos = {}) => {
    const body = typeof corpo === 'string' || corpo === undefined ? corpo : JSON.stringify(corpo);
    const resposta = await fetch(`http://127.0.0.1:${port}${caminho}`, { method: metodo, headers: cabecalhos, ...(body !== undefined && { body }) });
    const texto = await resposta.text();
    return { status: resposta.status, corpo: texto ? JSON.parse(texto) : null };
  };
  return { chamar, port };
}

test('P1, P3, P5, P6 e P7: o caminho completo de um pedido pela API', async (t) => {
  const { chamar } = await ligar(t);
  const criado = await chamar('POST', '/pedidos', LAMPADA);
  assert.deepEqual([criado.status, criado.corpo.numero, criado.corpo.situacao], [201, 1, 'aberto']);

  const concluido = await chamar('POST', '/pedidos/1/conclusao');
  assert.deepEqual([concluido.status, concluido.corpo.situacao], [200, 'concluido']);
  assert.deepEqual(await chamar('POST', '/pedidos/1/conclusao'), concluido);

  assert.deepEqual((await chamar('GET', '/pedidos?situacao=aberto')).corpo, []);
  assert.deepEqual((await chamar('GET', '/pedidos')).corpo, [concluido.corpo]);
  assert.deepEqual(await chamar('DELETE', '/pedidos/1'), { status: 204, corpo: null });
  assert.deepEqual((await chamar('GET', '/pedidos')).corpo, []);
});

test('P2, P4 e P8: a recusa da regra vira o código certo', async (t) => {
  const { chamar } = await ligar(t);
  const incompleto = await chamar('POST', '/pedidos', { titulo: 'Portão' });
  assert.deepEqual([incompleto.status, incompleto.corpo.erro.codigo], [400, 'pedido_recusado']);
  assert.deepEqual(incompleto.corpo.erro.campos, { local: 'Preencha o local.' });

  assert.equal((await chamar('GET', '/pedidos?situacao=pendente')).status, 400);
  assert.equal((await chamar('POST', '/pedidos/9/conclusao')).status, 404);
  assert.equal((await chamar('DELETE', '/pedidos/9')).corpo.erro.codigo, 'pedido_inexistente');
});

test('P9: corpo que não é JSON e corpo grande demais são recusados com motivo', async (t) => {
  const { chamar } = await ligar(t);
  assert.equal((await chamar('POST', '/pedidos', '{ quebrado')).status, 400);
  const grande = await chamar('POST', '/pedidos', { ...LAMPADA, descricao: 'x'.repeat(200_000) });
  assert.deepEqual([grande.status, grande.corpo.erro.codigo], [413, 'corpo_grande']);
  assert.deepEqual((await chamar('GET', '/pedidos')).corpo, []);
});

test('P10: outra página e outro endereço não usam a API', async (t) => {
  const { chamar, port } = await ligar(t);
  assert.equal((await chamar('POST', '/pedidos', LAMPADA, { Origin: 'http://outra-pagina.example' })).status, 403);
  assert.equal((await chamar('POST', '/pedidos', LAMPADA, { Origin: `http://127.0.0.1:${port}` })).status, 201);

  // O fetch não deixa trocar o Host, por isso o pedido cru.
  const [resposta] = await once(request({ port, host: '127.0.0.1', path: '/pedidos', headers: { Host: 'zelo.example' } }).end(), 'response');
  resposta.resume();
  assert.equal(resposta.statusCode, 403);
});

test('P11: a página só carrega arquivos da própria API', async (t) => {
  const { port } = await ligar(t);
  const pagina = await fetch(`http://127.0.0.1:${port}/`);
  assert.match(pagina.headers.get('content-security-policy') ?? '', /default-src 'self'/);
  assert.match(await pagina.text(), /<h1>Quadro de pedidos<\/h1>/);
  assert.equal((await fetch(`http://127.0.0.1:${port}/../src/api.ts`)).status, 404);
});
