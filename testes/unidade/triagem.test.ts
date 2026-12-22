import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { NIVEIS, triar } from '../../.claude/skills/triagem-de-manutencao/scripts/triar.ts';
import type { Nivel } from '../../.claude/skills/triagem-de-manutencao/scripts/triar.ts';

const pasta = fileURLToPath(new URL('../../.claude/skills/triagem-de-manutencao/', import.meta.url));
const casos: { grupo: string; nivel: Nivel; texto: string }[] = JSON.parse(readFileSync(`${pasta}referencias/casos.json`, 'utf8'));
const doGrupo = (nome: string) => casos.filter(({ grupo }) => grupo === nome);

test('triagem: acerta os casos escritos com palavras conhecidas', () => {
  for (const { nivel, texto } of [...doGrupo('ajuste'), ...doGrupo('conferencia')]) assert.equal(triar(texto).nivel, nivel, texto);
});

test('triagem: quando erra na fala de morador, avisa que está em dúvida', () => {
  const errados = doGrupo('morador').filter(({ nivel, texto }) => triar(texto).nivel !== nivel);
  assert.equal(errados.length, 8, 'mudou o número de erros: atualize o README e a tela');
  for (const { texto } of errados) assert.equal(triar(texto).duvida, true, texto);
});

test('triagem: negação não vira sinal, e vale o risco mais grave', () => {
  assert.deepEqual(triar('Conferi e está sem cheiro de gás, só o interfone chiando').sinais, []);
  const { nivel, sinais } = triar('Vazamento no teto e a tomada soltando faísca');
  assert.equal(nivel, 'emergencia');
  assert.deepEqual(sinais.map(({ risco }) => risco), ['fogo', 'água']);
});

test('triagem: a fila que sai da linha de comando volta ordenada por gravidade', () => {
  const pedido = (numero: number, titulo: string) => ({ numero, titulo, local: 'Hall', descricao: '' });
  const fila = JSON.stringify([pedido(1, 'Pintar o corrimão'), pedido(2, 'Cheiro de gás'), pedido(3, 'Lâmpada queimada')]);
  const { stdout } = spawnSync(process.execPath, [`${pasta}scripts/triar.ts`], { input: fila, encoding: 'utf8' });
  const triados: { numero: number; nivel: Nivel }[] = JSON.parse(stdout);
  assert.deepEqual(triados.map(({ numero }) => numero), [2, 1, 3]);
  assert.ok(triados.every(({ nivel }) => NIVEIS.includes(nivel)));
});
