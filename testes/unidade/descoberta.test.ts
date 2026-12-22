import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';
import type { Modelo, PedidoAoModelo } from '../../comum/modelo.ts';
import { modeloGravado } from '../../comum/modelo.ts';
import { desenharFluxo, priorizar, rodarCadeia } from '../../descoberta/cadeia.ts';
import { conferirBacklog, conferirFluxo, conferirLacunas, conferirMensagens } from '../../descoberta/esquemas.ts';
import type { Fluxo } from '../../descoberta/esquemas.ts';
import { montarPrompt, rodarEtapa } from '../../descoberta/etapa.ts';

const pasta = fileURLToPath(new URL('../../descoberta/', import.meta.url));

const FLUXO: Fluxo = {
  passos: [
    { id: 'abrir', tipo: 'inicio', texto: 'Abrir a agenda' },
    { id: 'tem_vaga', tipo: 'decisao', texto: 'Há horário livre?' },
    { id: 'escolher', tipo: 'acao', texto: 'Escolher o horário' },
    { id: 'sem_vaga', tipo: 'falha', texto: 'Nenhum horário livre' },
    { id: 'sem_rede', tipo: 'falha', texto: 'O pedido não chegou' },
    { id: 'marcada', tipo: 'fim', texto: 'Visita marcada' },
  ],
  ligacoes: [
    { de: 'abrir', para: 'tem_vaga', quando: '' },
    { de: 'tem_vaga', para: 'escolher', quando: 'sim' },
    { de: 'tem_vaga', para: 'sem_vaga', quando: 'não' },
    { de: 'escolher', para: 'marcada', quando: '' },
    { de: 'escolher', para: 'sem_rede', quando: 'sem internet' },
    { de: 'sem_vaga', para: 'abrir', quando: '' },
    { de: 'sem_rede', para: 'escolher', quando: '' },
  ],
};

test('fluxo: o completo passa, e cada defeito é apontado pelo nome', () => {
  assert.deepEqual(conferirFluxo(FLUXO), []);
  const semVolta = { ...FLUXO, ligacoes: FLUXO.ligacoes.filter(({ de }) => de !== 'sem_vaga') };
  assert.deepEqual(conferirFluxo(semVolta), ['Quem chega em "sem_vaga" fica preso, porque não há saída.']);
  const semCondicao = { ...FLUXO, ligacoes: FLUXO.ligacoes.map((l) => ({ ...l, quando: '' })) };
  assert.match(conferirFluxo(semCondicao)[0]!, /de "tem_vaga" para "escolher" sai de uma decisão/);
  const semEscolha = { ...FLUXO, ligacoes: FLUXO.ligacoes.filter(({ para }) => para !== 'sem_vaga') };
  assert.match(conferirFluxo(semEscolha)[0]!, /decisão "tem_vaga" tem 1 saída/);
  const solto = { ...FLUXO, ligacoes: [...FLUXO.ligacoes.slice(0, 3), { de: 'escolher', para: 'marcado', quando: '' }, ...FLUXO.ligacoes.slice(5)] };
  assert.deepEqual(conferirFluxo(solto), ['Uma ligação cita "marcado", que não está em passos.', 'Nenhuma ligação chega em "sem_rede". Acrescente uma, saindo do passo que vem antes dele.', 'Nenhuma ligação chega em "marcada". Acrescente uma, saindo do passo que vem antes dele.']);
});

test('fluxo: texto com sinal especial não quebra o desenho', () => {
  const desenho = desenharFluxo({ ...FLUXO, passos: FLUXO.passos.map((p) => ({ ...p, texto: `${p.texto} "]; fim` })) });
  assert.match(desenho, /^flowchart TD\n {2}p1\(\["Abrir a agenda/);
  assert.doesNotMatch(desenho, /; fim/);
  assert.match(desenho, /p2 -->\|"não"\| p4/);
});

test('mensagens: limite, palavra que culpa e código trocado são recusados', () => {
  const boa = { codigo: 'F1', titulo: 'Esse horário já foi escolhido', texto: 'Escolha outro horário para continuar.', botao: 'Ver horários' };
  assert.deepEqual(conferirMensagens({ mensagens: [boa] }, ['F1']), []);
  assert.match(conferirMensagens({ mensagens: [{ ...boa, titulo: 'x'.repeat(41) }] }, ['F1'])[0]!, /tem 41 caracteres e o limite é 40/);
  assert.match(conferirMensagens({ mensagens: [{ ...boa, texto: 'Horário inválido.' }] }, ['F1'])[0]!, /usa "inválido"/);
  assert.deepEqual(conferirMensagens({ mensagens: [{ ...boa, codigo: 'F9' }] }, ['F1']), ['Falta a mensagem de F1.', 'O código F9 não está na lista de falhas.']);
});

test('backlog: retorno inventado e retorno esquecido são apontados', () => {
  const item = { titulo: 'Lembrete', historia: 'Como morador, quero um lembrete, para não esquecer.', retornos: ['r07', 'r99'], impacto: 3, esforco: 1 };
  assert.deepEqual(conferirBacklog({ itens: [item] }, ['r07', 'r08']), ['O retorno r99 não existe na lista.', 'O retorno r08 não está em nenhum item.']);
});

test('backlog: a prioridade é conta do código', () => {
  const item = { titulo: '', historia: '', retornos: ['r01'], impacto: 5, esforco: 5 };
  const ordem = priorizar({ itens: [{ ...item, titulo: 'caro' }, { ...item, titulo: 'barato', impacto: 3, esforco: 1 }, { ...item, titulo: 'pedido por três', retornos: ['r01', 'r02', 'r03'] }] });
  assert.deepEqual(ordem.map(({ titulo, pontos }) => [titulo, pontos]), [['barato', 3], ['pedido por três', 3], ['caro', 1]]);
});

test('lacunas: exige pergunta de verdade, estados variados e alguma prioridade', () => {
  const lacuna = { pergunta: 'Quem confirma a visita', porque: '', quemResponde: 'sindico' as const, impacto: 'baixo' as const };
  assert.equal(conferirLacunas({ lacunas: [lacuna, lacuna], casos: [{ situacao: '', estado: 'erro', tela: '' }] }).length, 5);
});

test('etapa: o problema volta para o modelo, e na terceira recusa fica para uma pessoa', async () => {
  const pedidos: PedidoAoModelo[] = [];
  const respostas = ['{ "cortado', '{ "nota": "alta" }', '{ "nota": 9 }'];
  const modelo: Modelo = async (pedido) => ({ texto: respostas[pedidos.push(pedido) - 1]!, chamadas: [], tokensEntrada: 0, tokensSaida: 0 });
  const { aprovado, tentativas, saida } = await rodarEtapa(modelo, '1-lacunas.md', { briefing: 'x' }, z.object({ nota: z.number() }), ({ nota }) => (nota > 5 ? ['A nota passa de 5.'] : []));
  assert.deepEqual([aprovado, saida], [false, { nota: 9 }]);
  assert.match(tentativas[0]!.problemas[0]!, /não é um JSON completo/);
  assert.match(tentativas[1]!.problemas[0]!, /^nota: /);
  assert.match(String(pedidos[2]!.mensagens.at(-1)!.content), /nota: /);
});

test('prompts: têm versão e limite, e todo espaço é preenchido', () => {
  const dados = { briefing: 'b', lacunas: 'l', falhas: 'f', retornos: 'r' };
  for (const arquivo of readdirSync(`${pasta}prompts`)) {
    const { texto, versao, maximo } = montarPrompt(arquivo, dados);
    assert.ok(versao >= 1 && maximo >= 500, arquivo);
    assert.doesNotMatch(texto, /\{\{|^---/m, arquivo);
  }
  assert.throws(() => montarPrompt('1-lacunas.md', {}), /pede "briefing"/);
});

test('cadeia: as gravações reproduzem as saídas versionadas, e nenhum pedido ao modelo leva dado pessoal', { skip: !existsSync(`${pasta}gravacoes.json`) }, async () => {
  const enviados: string[] = [];
  const gravado = modeloGravado(`${pasta}gravacoes.json`);
  const { retornos, ...etapas } = await rodarCadeia((pedido) => { enviados.push(JSON.stringify(pedido)); return gravado(pedido); });
  const { modelo: _, gravadoEm: __, ...versionado } = JSON.parse(readFileSync(`${pasta}saidas/cadeia.json`, 'utf8'));
  assert.deepEqual(JSON.parse(JSON.stringify(etapas)), versionado);
  assert.equal(retornos.limpos.length, 10);
  assert.doesNotMatch(enviados.join(), /Marlene|Oswaldo|Wagner|90000|123\.456|example\.com/);
});
