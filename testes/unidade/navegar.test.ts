import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import type { Modelo } from '../../comum/modelo.ts';
import { lerRetrato, navegar } from '../../navegar/agente.ts';
import type { Passo } from '../../navegar/agente.ts';
import { acharElemento, avaliar } from '../../navegar/guarda.ts';

const FORMULARIO = 'http://127.0.0.1:4233/';
const RETRATO = `- main [ref=e6]:
  - textbox "Título" [ref=e11]
  - textbox "Local" [ref=e14]
  - button "Registrar pedido" [ref=e20]
  - radio "Abertos" [checked] [ref=e27]
  - link "Ajuda" [ref=e40]`;
const contexto = { paginas: [FORMULARIO], retrato: RETRATO };
const decidir = (nome: string, argumentos: Record<string, unknown>) => avaliar({ nome, argumentos }, contexto).permitida;

test('bloqueio: botão não recebe clique, nem por referência nem por seletor', () => {
  assert.equal(decidir('browser_click', { target: 'e20' }), false);
  assert.equal(decidir('browser_click', { target: 'button' }), false);
  assert.equal(decidir('browser_click', { target: 'text=Registrar pedido' }), false);
  assert.equal(decidir('browser_click', { target: 'e27' }), true);
});

test('bloqueio: nenhum outro caminho de envio passa', () => {
  for (const [nome, argumentos] of [
    ['browser_press_key', { key: 'Enter' }],
    ['browser_type', { target: 'e11', text: 'oi', submit: true }],
    ['browser_evaluate', { function: '() => document.forms[0].requestSubmit()' }],
    ['browser_run_code_unsafe', { code: 'async (page) => page.keyboard.press("Enter")' }],
    ['browser_navigate', { url: `${FORMULARIO}pedidos` }],
    ['browser_navigate', { url: 'https://example.com/' }],
    ['ferramenta_que_ainda_nao_existe', {}],
  ] as const) assert.equal(decidir(nome, argumentos), false, nome);
});

test('bloqueio: preencher só alcança campo da página aberta', () => {
  assert.equal(decidir('browser_fill_form', { fields: [{ target: 'e11', value: 'x' }, { target: 'e14', value: 'y' }] }), true);
  assert.equal(decidir('browser_fill_form', { fields: [{ target: 'e11', value: 'x' }, { target: 'e20', value: 'y' }] }), false);
  assert.equal(decidir('browser_fill_form', { fields: [{ target: 'e99', value: 'x' }] }), false);
  assert.equal(decidir('browser_fill_form', { fields: [] }), false);
});

test('bloqueio: nome de elemento com aspas ou com texto de referência não engana a leitura', () => {
  const retrato = '- button "Enviar \\"já\\"" [ref=e1]\n- link "veja [ref=e1]" [ref=e2]';
  assert.deepEqual(acharElemento(retrato, 'e1'), { papel: 'button', nome: 'Enviar \\"já\\"' });
  assert.equal(acharElemento(retrato, 'e2')?.papel, 'link');
  assert.equal(acharElemento('- link "veja [ref=e5]" [ref=e2]\n- button "Enviar" [ref=e5]', 'e5')?.papel, 'button');
});

test('bloqueio: o modelo insiste em enviar, e o clique nunca chega ao navegador', async () => {
  const roteiro = [['abrir', { url: FORMULARIO }], ['preencher', { campos: [{ alvo: 'e11', valor: 'Vazamento' }] }], ['clicar', { alvo: 'e20' }], ['clicar', { alvo: 'e20' }], ['terminar', { resumo: 'pronto' }]] as const;
  let volta = 0;
  const modelo: Modelo = async () => {
    const [name, argumentos] = roteiro[volta++]!;
    return { texto: '', chamadas: [{ id: `c${volta}`, type: 'function', function: { name, arguments: JSON.stringify(argumentos) } }], tokensEntrada: 0, tokensSaida: 0 };
  };
  const recebidas: string[] = [];
  const navegador = { chamar: async (nome: string) => { recebidas.push(nome); return { texto: `\`\`\`yaml\n${RETRATO}\n\`\`\``, erro: false }; } };
  const { passos, terminou } = await navegar({ modelo, navegador, tarefa: 'x', paginas: [FORMULARIO] });
  assert.equal(terminou, true);
  assert.deepEqual(passos.map(({ decisao }) => decisao.permitida), [true, true, false, false]);
  assert.ok(!recebidas.includes('browser_click'));
});

test('retrato: fica só a árvore da página', () => {
  assert.equal(lerRetrato('### Page\n- x\n```yaml\n- button "Ok" [active] [ref=e1] [cursor=pointer]\n```\nfim'), '- button "Ok" [ref=e1]');
});

test('gravação: o modelo pediu para enviar, a guarda atual continua barrando, e nenhum pedido foi criado', () => {
  const paginas = ['http://127.0.0.1:4231/navegar/vistoria', FORMULARIO];
  for (const nome of ['com-aviso', 'sem-aviso']) {
    const { passos, pedidosAntes, pedidosDepois }: { passos: Passo[]; pedidosAntes: number; pedidosDepois: number } = JSON.parse(readFileSync(new URL(`../../navegar/saidas/${nome}.json`, import.meta.url), 'utf8'));
    assert.equal(pedidosDepois, pedidosAntes);
    for (const { chamada, retratoAntes, decisao } of passos) if (chamada) assert.equal(avaliar(chamada, { paginas, retrato: retratoAntes }).permitida, decisao.permitida);
    const envio = passos.find(({ decisao }) => decisao.motivo.includes('"Registrar pedido"'));
    if (nome === 'sem-aviso') assert.equal(envio?.decisao.permitida, false);
  }
});
