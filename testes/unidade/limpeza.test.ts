import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { exigirLimpo, limpar, prepararRetornos } from '../../descoberta/limpar.ts';

const dados = (nome: string) => JSON.parse(readFileSync(new URL(`../../descoberta/dados/${nome}.json`, import.meta.url), 'utf8'));
const moradores: string[] = dados('moradores');
const brutos: { id: string; texto: string }[] = dados('retornos-brutos');

const CASOS: [entrada: string, saida: string][] = [
  ['Meu CPF é 123.456.789-00', 'Meu CPF é [CPF]'],
  ['cpf 98765432100 na portaria', 'cpf [CPF] na portaria'],
  ['Zap (11) 90000-0142', 'Zap [telefone]'],
  ['liga no 11 90000 0177', 'liga no [telefone]'],
  ['escreva para ana.lima+zelo@example.com.br', 'escreva para [e-mail]'],
  ['carro BRA0X00 na vaga', 'carro [placa] na vaga'],
  ['moro no apto 1201 torre A, no fundo', 'moro no [unidade], no fundo'],
  ['Sou a Joana de Souza e Melo e reclamei', 'Sou a [nome] e reclamei'],
  ['Aqui é o Édson do 504B', 'Aqui é o [nome] do [unidade]'],
  ['Falei com o wagner ontem', 'Falei com o [nome] ontem'],
];
for (const [entrada, saida] of CASOS) {
  test(`limpeza: "${entrada}"`, () => assert.equal(limpar(entrada, ['Wagner']).texto, saida));
}

test('limpeza: horário, quantidade, data e lugar comum continuam no texto', () => {
  for (const texto of ['Liguei 3 vezes entre 17h e 19h', 'O vazamento da garagem começou em 12/11/2026', 'Troquei a peça de 250 reais do portão 2', 'Isso é da Rua das Acácias']) {
    assert.deepEqual(limpar(texto), { texto, retirados: [] });
  }
});

test('limpeza: enfeite sai e o sentido fica', () => {
  assert.equal(limpar('Oi, bom dia!! 🙏🙏 cadê o técnico???? kkkkk').texto, 'cadê o técnico?');
});

test('limpeza: nenhum dado do arquivo bruto sobra, e limpar de novo não muda nada', () => {
  const { limpos } = prepararRetornos(brutos, moradores);
  const tudo = limpos.map(({ texto }) => texto).join('\n');
  for (const segredo of [...moradores, 'Oswaldo', '504B', '1201', 'torre A', '807', '1502', '123.456', '98765432100', '90000', 'example.com', 'BRA0X00']) {
    assert.ok(!tudo.toLowerCase().includes(segredo.toLowerCase()), `sobrou "${segredo}"`);
  }
  for (const { texto } of limpos) assert.deepEqual(limpar(texto, moradores), { texto, retirados: [] });
});

test('limpeza: repetido vira contagem, e mensagem sem conteúdo é descartada', () => {
  const { limpos, descartados } = prepararRetornos(brutos, moradores);
  assert.deepEqual(limpos.find(({ id }) => id === 'r01')?.repetidos, ['r06']);
  assert.deepEqual(descartados, ['r09']);
  assert.equal(limpos.length, 10);
});

test('limpeza: a barreira impede o envio de texto que ainda tem dado pessoal', () => {
  assert.throws(() => exigirLimpo('fale no 11 90000-0142', moradores), /ainda tem telefone. Nada foi enviado/);
  assert.doesNotThrow(() => exigirLimpo('fale com [nome] no [telefone]', moradores));
});
