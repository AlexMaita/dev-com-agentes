import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import type { TestContext } from 'node:test';
import { fileURLToPath } from 'node:url';
import { armazenarEmArquivo } from '../../pedidos/src/armazenamento.ts';

const CLI = fileURLToPath(new URL('../../pedidos/src/cli.ts', import.meta.url));

function terminal(t: TestContext) {
  const pasta = mkdtempSync(join(tmpdir(), 'zelo-'));
  t.after(() => rmSync(pasta, { recursive: true, force: true }));
  const arquivo = join(pasta, 'pedidos.json');
  const zelo = (...argumentos: string[]) => {
    const { status, stdout, stderr } = spawnSync(process.execPath, [CLI, ...argumentos], { encoding: 'utf8', env: { ...process.env, ZELO_ARQUIVO: arquivo } });
    return { codigo: status, saida: stdout.trim(), erro: stderr.trim() };
  };
  return { pasta, arquivo, zelo };
}

test('C1, C2 e C5: os comandos usam as mesmas regras e guardam entre execuções', (t) => {
  const { zelo } = terminal(t);
  assert.equal(zelo('criar', '--titulo', 'Portão travado', '--local', 'Entrada').saida, 'Pedido 1 registrado.');
  const [aberto] = JSON.parse(zelo('listar', '--situacao', 'aberto', '--json').saida);
  assert.deepEqual([aberto.numero, aberto.titulo], [1, 'Portão travado']);

  const primeira = JSON.parse(zelo('concluir', '1', '--json').saida);
  assert.deepEqual(JSON.parse(zelo('concluir', '1', '--json').saida), primeira);
  assert.equal(zelo('remover', '1').codigo, 0);
  assert.equal(zelo('listar').saida, 'Nenhum pedido.');
  assert.equal(JSON.parse(zelo('criar', '--titulo', 'Outro', '--local', 'Hall', '--json').saida).numero, 2);
});

test('C6: o código de saída separa regra recusada de comando errado', (t) => {
  const { zelo } = terminal(t);
  const recusado = zelo('criar', '--titulo', 'Portão');
  assert.equal(recusado.codigo, 1);
  assert.match(recusado.erro, /local: Preencha o local/);
  assert.equal(zelo('concluir', '5').codigo, 1);
  for (const errado of [[], ['apagar'], ['concluir'], ['concluir', 'um'], ['listar', '--cor', 'azul']]) {
    const { codigo, erro } = zelo(...errado);
    assert.equal(codigo, 2, errado.join(' '));
    assert.match(erro, /Uso:/);
  }
});

test('C4: arquivo estragado para o comando e continua como estava', (t) => {
  const { arquivo, zelo } = terminal(t);
  for (const conteudo of ['{ "proximo": 3, "pedi', '{ "proximo": 1, "pedidos": [{ "numero": "um" }] }']) {
    writeFileSync(arquivo, conteudo);
    const { codigo, erro } = zelo('criar', '--titulo', 'Portão', '--local', 'Entrada');
    assert.equal(codigo, 1);
    assert.ok(erro.includes(arquivo) && erro.includes('Nada foi gravado'));
    assert.equal(readFileSync(arquivo, 'utf8'), conteudo);
  }
});

test('C3: gravação que falha no meio não toca no arquivo anterior nem deixa sobra', (t) => {
  const { pasta, arquivo, zelo } = terminal(t);
  zelo('criar', '--titulo', 'Portão', '--local', 'Entrada');
  const antes = readFileSync(arquivo, 'utf8');
  const { proximo, pedidos } = armazenarEmArquivo(arquivo).ler();
  // O número grande demais derruba o JSON.stringify depois de tudo pronto para gravar.
  assert.throws(() => armazenarEmArquivo(arquivo).gravar({ proximo: 1n as unknown as number, pedidos }));
  assert.equal(readFileSync(arquivo, 'utf8'), antes);

  // Aqui o arquivo provisório chega a existir, e a troca de nome é que falha.
  const ocupado = join(pasta, 'pasta-no-lugar-do-arquivo');
  armazenarEmArquivo(join(ocupado, 'dentro.json')).gravar({ proximo, pedidos });
  assert.throws(() => armazenarEmArquivo(ocupado).gravar({ proximo, pedidos }));
  assert.ok(existsSync(join(ocupado, 'dentro.json')));
  assert.deepEqual(readdirSync(pasta).sort(), ['pasta-no-lugar-do-arquivo', 'pedidos.json']);
});
