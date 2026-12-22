import assert from 'node:assert/strict';
import { once } from 'node:events';
import { existsSync } from 'node:fs';
import { request } from 'node:http';
import type { AddressInfo } from 'node:net';
import { fileURLToPath } from 'node:url';
import { after, before, test } from 'node:test';
import { PAGINAS } from '../../tela/paginas.ts';
import { criarTela } from '../../tela/servidor.ts';

const servidor = criarTela({ ligar: async () => {}, estado: () => ({ situacao: 'desligada', recado: '' }), desligar: () => {} });
before(async () => { servidor.listen(0, '127.0.0.1'); await once(servidor, 'listening'); });
after(() => { servidor.close(); });

/** O fetch não deixa trocar o Host nem manda "..", por isso o pedido sai pelo node:http. */
async function pedir(caminho: string, { metodo = 'GET', corpo, cabecalhos = {} }: { metodo?: string; corpo?: string; cabecalhos?: Record<string, string> } = {}) {
  const { port } = servidor.address() as AddressInfo;
  const pedido = request({ port, host: '127.0.0.1', path: caminho, method: metodo, headers: { 'Content-Type': 'application/json', ...cabecalhos } });
  pedido.end(corpo);
  const [resposta] = await once(pedido, 'response');
  let texto = '';
  for await (const parte of resposta) texto += parte;
  return { status: resposta.statusCode as number, texto, cabecalhos: resposta.headers };
}

test('caderno: todo artefato citado existe e pode ser aberto', async () => {
  for (const { arquivo, descricao } of PAGINAS.flatMap(({ artefatos }) => artefatos)) {
    assert.ok(existsSync(fileURLToPath(new URL(`../../${arquivo}`, import.meta.url))), `falta ${arquivo}`);
    assert.equal((await pedir(`/artefato?arquivo=${encodeURIComponent(arquivo)}`)).status, 200, arquivo);
    if (/\.(png|jpg)$/.test(arquivo)) assert.ok(descricao, `imagem sem descrição: ${arquivo}`);
  }
});

test('caderno: arquivo fora da lista não abre', async () => {
  for (const caminho of ['/artefato?arquivo=entrar/.env.local', '/artefato?arquivo=../../../segredo.txt', '/artefato', '/../package.json', '/apresentacao/../../package.json', '/__proto__']) {
    assert.equal((await pedir(caminho)).status, 404, caminho);
  }
});

test('caderno: outro endereço e outra página são recusados', async () => {
  assert.equal((await pedir('/', { cabecalhos: { Host: 'outro.example' } })).status, 403);
  assert.equal((await pedir('/limpar', { metodo: 'POST', corpo: '{"texto":"oi"}', cabecalhos: { Origin: 'http://outra-pagina.example' } })).status, 403);
});

test('caderno: a página só carrega o que é da própria máquina', async () => {
  const { cabecalhos } = await pedir('/');
  assert.match(String(cabecalhos['content-security-policy']), /^default-src 'self'; frame-src http:\/\/127\.0\.0\.1:4231 /);
});

test('caderno: limpar e triar respondem ao texto, e texto vazio ou longo é recusado', async () => {
  const enviar = (caminho: string, texto: string) => pedir(caminho, { metodo: 'POST', corpo: JSON.stringify({ texto }) });
  assert.ok(!(await enviar('/limpar', 'Meu zap é (11) 90000-0142')).texto.includes('90000'));
  assert.equal(JSON.parse((await enviar('/triar', 'Cheiro de gás no corredor')).texto).nivel, 'emergencia');
  assert.equal((await enviar('/triar', ' ')).status, 400);
  assert.equal((await enviar('/triar', 'a'.repeat(601))).status, 400);
});
