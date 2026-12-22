import assert from 'node:assert/strict';
import { test } from 'node:test';
import { armazenarEmMemoria } from '../../pedidos/src/armazenamento.ts';
import { PedidoInexistente, PedidoRecusado } from '../../pedidos/src/pedido.ts';
import { criarServico } from '../../pedidos/src/servico.ts';

const LAMPADA = { titulo: 'Lâmpada queimada', local: 'Garagem, vaga 12' };

/** O relógio anda um minuto a cada consulta, para o teste enxergar data que mudou sem querer. */
function servicoDeTeste() {
  let minutos = 0;
  return criarServico(armazenarEmMemoria(), () => new Date(Date.UTC(2026, 11, 22, 9, minutos++)));
}

const recusa = (campos: Record<string, RegExp>) => (erro: unknown) => {
  assert.ok(erro instanceof PedidoRecusado);
  assert.deepEqual(Object.keys(erro.campos), Object.keys(campos));
  for (const [campo, motivo] of Object.entries(campos)) assert.match(erro.campos[campo] ?? '', motivo);
  return true;
};

test('P1: pedido registrado nasce aberto, com número e data', () => {
  assert.deepEqual(servicoDeTeste().registrar({ ...LAMPADA, titulo: '  Lâmpada queimada  ' }), {
    numero: 1, titulo: 'Lâmpada queimada', local: 'Garagem, vaga 12', descricao: '',
    situacao: 'aberto', criadoEm: '2026-12-22T09:00:00.000Z', concluidoEm: null,
  });
});

test('P2: cada campo recusado diz o motivo, e nada é guardado', () => {
  const servico = servicoDeTeste();
  assert.throws(() => servico.registrar({ titulo: ' a ' }), recusa({ titulo: /pelo menos 3/, local: /Preencha o local/ }));
  assert.throws(() => servico.registrar({ ...LAMPADA, titulo: 'x'.repeat(81) }), recusa({ titulo: /até 80/ }));
  assert.throws(() => servico.registrar({ ...LAMPADA, situacao: 'concluido' }), recusa({ situacao: /não existe/ }));
  assert.throws(() => servico.registrar(null), recusa({ pedido: /objeto/ }));
  assert.deepEqual(servico.listar(), []);
});

test('P2: os limites exatos são aceitos', () => {
  const servico = servicoDeTeste();
  servico.registrar({ titulo: 'x'.repeat(3), local: 'x'.repeat(2) });
  servico.registrar({ titulo: 'x'.repeat(80), local: 'x'.repeat(60), descricao: 'x'.repeat(500) });
  assert.equal(servico.listar().length, 2);
});

test('P3: a lista vem do mais novo para o mais antigo e respeita o filtro', () => {
  const servico = servicoDeTeste();
  for (const titulo of ['Primeiro', 'Segundo', 'Terceiro']) servico.registrar({ ...LAMPADA, titulo });
  servico.concluir(2);
  const numeros = (situacao?: string) => servico.listar(situacao).map(({ numero }) => numero);
  assert.deepEqual([numeros(), numeros('aberto'), numeros('concluido')], [[3, 2, 1], [3, 1], [2]]);
});

test('P4: situação desconhecida é recusada com os valores aceitos', () => {
  assert.throws(() => servicoDeTeste().listar('pendente'), /"pendente" não existe. Use aberto ou concluido/);
});

test('P5 e P6: concluir guarda a data, e concluir de novo devolve o mesmo pedido', () => {
  const servico = servicoDeTeste();
  servico.registrar(LAMPADA);
  const primeira = servico.concluir(1);
  assert.deepEqual([primeira.situacao, primeira.concluidoEm], ['concluido', '2026-12-22T09:01:00.000Z']);
  assert.deepEqual(servico.concluir(1), primeira);
});

test('P7: o número de um pedido removido não volta', () => {
  const servico = servicoDeTeste();
  servico.registrar(LAMPADA);
  servico.registrar(LAMPADA);
  servico.remover(2);
  assert.equal(servico.registrar(LAMPADA).numero, 3);
  assert.deepEqual(servico.listar().map(({ numero }) => numero), [3, 1]);
});

test('P8: concluir ou remover número inexistente explica o que conferir', () => {
  const servico = servicoDeTeste();
  assert.throws(() => servico.concluir(7), PedidoInexistente);
  assert.throws(() => servico.remover(7), /pedido 7 não existe. Confira o número/);
});
