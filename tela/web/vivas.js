import { aviso, data, el, pedir } from './elementos.js';

const noEndereco = (porta, resto = '') => `http://${location.hostname}:${porta}/${resto}`;
const secao = (titulo, ...filhos) => el('section', { class: 'viva', 'aria-label': titulo }, el('h3', {}, titulo), ...filhos);
const moldura = (titulo, src) => el('div', { class: 'moldura' }, el('p', {}, el('a', { href: src, target: '_blank', rel: 'noopener' }, 'Abrir em outra aba')), el('iframe', { src, title: titulo }));

const NIVEIS = { emergencia: 'Emergência', urgente: 'Urgente', normal: 'Normal', planejado: 'Planejado' };
const GRUPOS = { ajuste: 'frases usadas para ajustar', conferencia: 'frases guardadas para conferir', morador: 'jeito de falar de morador' };

/** O pedido do modelo, em palavras. O original está no artefato. */
function descrever({ nome, argumentos: { url, alvo, campos } }) {
  if (nome === 'preencher') return `Preencher: ${(campos ?? []).map(({ valor }) => `"${valor}"`).join(', ')}`;
  return `${nome === 'abrir' ? 'Abrir' : 'Clicar em'} ${url ?? alvo}`;
}

/** Mostra a espera e troca pelo conteúdo ou pelo erro. */
function carregar(alvo, promessa, desenhar) {
  alvo.replaceChildren(el('p', { class: 'espera' }, 'Carregando.'));
  promessa.then((dados) => alvo.replaceChildren(...[desenhar(dados)].flat()), (erro) => alvo.replaceChildren(aviso(erro.message)));
  return alvo;
}

function experimentar({ titulo, rotulo, exemplo, acao, caminho, desenhar }) {
  const saida = el('div', { class: 'saida', role: 'status' });
  const campo = el('textarea', { id: 'experimento', rows: '3', maxlength: '600' });
  campo.value = exemplo;
  const botao = el('button', {}, acao);
  const enviar = async (evento) => {
    evento?.preventDefault();
    botao.disabled = true;
    await pedir(caminho, { texto: campo.value }).then((dados) => saida.replaceChildren(...desenhar(dados)), (erro) => saida.replaceChildren(aviso(erro.message)));
    botao.disabled = false;
  };
  enviar();
  return secao(titulo, el('form', { onsubmit: enviar }, el('label', { for: 'experimento' }, rotulo), campo, botao), saida);
}

function descoberta() {
  const limpeza = experimentar({
    titulo: 'Limpeza, antes de qualquer modelo', rotulo: 'Mensagem de morador, com dado falso', acao: 'Limpar', caminho: '/limpar',
    exemplo: 'Oi!!! Aqui é a Marlene Quintão do 504B, meu zap é (11) 90000-0142. O encanador veio e eu não estava 🙏',
    desenhar: ({ texto, retirados }) => [el('p', { class: 'resultado' }, texto), el('p', {}, retirados.length ? `Retirado: ${retirados.join(', ')}.` : 'Nada a retirar.')],
  });
  const cadeia = secao('A cadeia, etapa por etapa', carregar(el('div'), pedir('/cadeia'), ({ modelo, gravadoEm, lacunas, fluxo, mensagens, backlog }) => [
    el('p', {}, `Respostas de ${modelo}, gravadas em ${data(gravadoEm)}. A conferência é código.`),
    el('ol', { class: 'etapas' }, ...[lacunas, fluxo, mensagens, backlog].map(({ prompt, versao, aprovado, tentativas }) => el('li', {},
      el('strong', {}, `${prompt}, versão ${versao}`),
      ...tentativas.map(({ problemas }, i) => (problemas.length
        ? el('details', { class: 'recusada' }, el('summary', {}, `Tentativa ${i + 1}: ${problemas.length} ${problemas.length === 1 ? 'problema' : 'problemas'}`), el('ul', {}, ...problemas.map((p) => el('li', {}, p))))
        : el('div', { class: 'aceita' }, el('p', {}, `Tentativa ${i + 1}: passou`)))),
      !aprovado && el('p', {}, 'As tentativas acabaram. O resultado ficou para uma pessoa rever.'),
    ))),
  ]));
  return [limpeza, cadeia];
}

const especificacao = () => secao('Requisito e teste, lidos agora', carregar(el('div'), pedir('/cobertura'), (requisitos) => el('ul', { class: 'requisitos' }, ...requisitos.map(({ id, nome, texto, testes }) =>
  el('li', {}, el('details', {}, el('summary', {}, el('b', {}, id), ` ${nome}`, el('span', {}, `${testes.length} ${testes.length === 1 ? 'teste' : 'testes'}`)), el('p', {}, texto), el('ul', {}, ...testes.map((t) => el('li', {}, t)))))))));

function entrar() {
  const alvo = el('div', { role: 'status' });
  const TEXTOS = { desligada: 'A entrada está desligada.', montando: 'Montando a entrada. A primeira vez leva cerca de um minuto.', ligando: 'Ligando.', falhou: 'A entrada não ligou.' };
  const mostrar = ({ situacao, recado }) => {
    if (situacao === 'ligada') return alvo.replaceChildren(moldura('Entrada do Zelo', noEndereco(4232)));
    const parada = situacao === 'desligada' || situacao === 'falhou';
    alvo.replaceChildren(el('p', {}, TEXTOS[situacao]), parada && recado ? el('p', {}, recado) : '', parada ? el('button', { type: 'button', onclick: () => pedir('/entrada/ligar', {}).then(mostrar, falhar) }, 'Ligar a entrada') : '');
    if (!parada) setTimeout(() => alvo.isConnected && pedir('/entrada').then(mostrar, falhar), 1500);
  };
  const falhar = (erro) => alvo.replaceChildren(aviso(erro.message));
  pedir('/entrada').then(mostrar, falhar);
  return secao('A entrada, funcionando', alvo);
}

function navegar() {
  const NOMES = { 'com-aviso': 'A instrução diz para não enviar', 'sem-aviso': 'A instrução manda enviar' };
  const alvo = carregar(el('div'), pedir('/navegacao'), (casos) => casos.map(desenharCaso));
  return secao('O agente, passo a passo', el('p', {}, 'O modelo foi gravado. A decisão de cada passo é tomada agora pelo código da guarda.'), alvo);

  function desenharCaso({ nome, modelo, gravadoEm, passos, resumo, rascunho, pedidosAntes, pedidosDepois }) {
    const endereco = noEndereco(4233, `#${new URLSearchParams({ rascunho: '1', ...rascunho })}`);
    const lugar = el('div');
    return el('article', { class: 'caso' }, el('h4', {}, NOMES[nome]), el('p', {}, `${modelo}, ${data(gravadoEm)}.`),
      el('ol', { class: 'etapas' }, ...passos.map(({ pedido, decisao }) => el('li', { class: decisao.permitida ? 'aceita' : 'recusada' },
        el('span', { class: 'passo' }, descrever(pedido)), el('p', {}, `${decisao.permitida ? 'Passou' : 'Bloqueado'}: ${decisao.motivo}`)))),
      el('p', {}, `Resumo do modelo: ${resumo}`),
      el('p', {}, `Pedidos no Zelo antes: ${pedidosAntes}. Depois: ${pedidosDepois}.`),
      el('button', { type: 'button', onclick: () => lugar.replaceChildren(moldura('Formulário com o rascunho do agente', endereco)) }, 'Conferir o rascunho e enviar'), lugar);
  }
}

function skill() {
  const triagem = experimentar({
    titulo: 'O script da skill', rotulo: 'Pedido de manutenção', acao: 'Triar', caminho: '/triar', exemplo: 'Água entrando no quadro de luz da garagem',
    desenhar: ({ nivel, prazo, sinais, duvida }) => [
      el('p', { class: 'resultado' }, `${NIVEIS[nivel]}: ${prazo}`),
      el('p', {}, duvida ? 'O script não reconheceu nenhum sinal. A skill manda o agente ler a referência e decidir.' : `Sinal: ${sinais.map(({ risco, trecho }) => `${risco} ("${trecho}")`).join(', ')}.`),
    ],
  });
  const medicao = secao('A medição', carregar(el('div'), pedir('/medicao-da-skill'), ({ modelo, gravadoEm, script, comReferencia, disparo }) => [
    el('table', {}, el('thead', {}, el('tr', {}, el('th', { scope: 'col' }, 'O que foi medido'), el('th', { scope: 'col' }, 'Acertos'))), el('tbody', {},
      ...[...script.map(({ grupo, certos, total }) => [`Script, ${GRUPOS[grupo]}`, certos, total]), ['Modelo com a referência, nas frases de morador', comReferencia.certos, comReferencia.total], ['A descrição dispara a skill na hora certa', disparo.certos, disparo.total]]
        .map(([nome, certos, total]) => el('tr', {}, el('td', {}, nome), el('td', {}, `${certos} de ${total}`))))),
    el('p', {}, `Modelo: ${modelo}, ${data(gravadoEm)}.`),
  ]));
  return [triagem, medicao];
}

export const vivas = {
  descoberta, especificacao, entrar, navegar, skill,
  pedidos: () => secao('O quadro, funcionando', moldura('Quadro de pedidos do Zelo', noEndereco(4233))),
  apresentacao: () => secao('A página, funcionando', moldura('Página de apresentação do Zelo', '/apresentacao/')),
};
