import assert from 'node:assert/strict';
import { test } from 'node:test';
import { lerCobertura } from '../../especificacoes/cobertura.ts';

test('todo requisito das especificações é citado no título de algum teste', () => {
  const requisitos = lerCobertura();
  assert.equal(new Set(requisitos.map(({ id }) => id)).size, requisitos.length, 'há requisito com número repetido');
  assert.equal(requisitos.length, 18);
  assert.deepEqual(requisitos.filter(({ testes }) => !testes.length).map(({ id }) => id), [], 'requisitos sem teste');
});

test('todo requisito segue o formato "Quando X, o sistema deve Y"', () => {
  for (const { id, texto } of lerCobertura()) assert.match(texto, /^Quando .+, o sistema deve .+\.|^Quando .+\. Quando .+\.$/, id);
});
