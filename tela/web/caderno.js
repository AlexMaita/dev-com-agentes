import { aviso, el, pedir } from './elementos.js';
import { vivas } from './vivas.js';

const folha = document.querySelector('#folha');
const CAMPOS = [['pedido', 'Pedido'], ['feito', 'Feito'], ['conferido', 'Conferido'], ['falhou', 'Falhou']];

const paginas = await pedir('/dados').then((dados) => dados.paginas, (erro) => { folha.replaceChildren(aviso(erro.message)); return []; });
if (paginas.length) {
  montarIndice();
  addEventListener('hashchange', () => abrir(true));
  abrir(false);
}

function montarIndice() {
  document.querySelector('#indice').append(...paginas.map(({ id, titulo }, i) => el('li', {}, el('a', { href: `#${id}` }, el('span', {}, String(i + 1)), titulo))));
}

function abrir(porClique) {
  const pagina = paginas.find(({ id }) => `#${id}` === location.hash) ?? paginas[0];
  const numero = paginas.indexOf(pagina) + 1;
  for (const link of document.querySelectorAll('#indice a')) {
    const atual = link.hash === `#${pagina.id}`;
    if (atual) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
    if (atual) link.scrollIntoView({ block: 'nearest', inline: 'center' });
  }
  document.title = `${pagina.titulo} | Caderno de obra do Zelo`;
  folha.replaceChildren(relato(pagina, numero), anexos(pagina));
  if (porClique) { folha.focus({ preventScroll: true }); scrollTo({ top: 0 }); }
}

function relato(pagina, numero) {
  return el('article', { class: 'relato' }, el('div', { class: 'texto' },
    el('dl', { class: 'cabeca' }, ...[['Folha', `${numero} de ${paginas.length}`], ['Pasta', pagina.pasta], ['Data', '22/12/2026']].map(([nome, valor]) => el('div', {}, el('dt', {}, nome), el('dd', {}, valor)))),
    el('h2', {}, pagina.titulo),
    ...CAMPOS.map(([campo, rotulo]) => el('section', { class: campo }, el('h3', {}, rotulo), el('div', {}, ...pagina[campo].map((texto) => el('p', {}, texto))))),
    el('p', { class: 'carimbo' }, el('strong', {}, 'Conferido'), pagina.carimbo),
  ));
}

function anexos(pagina) {
  const visor = el('div', { class: 'visor' });
  const abas = pagina.artefatos.map((artefato) => el('button', { type: 'button', 'aria-pressed': 'false', onclick: ({ currentTarget }) => mostrar(artefato, currentTarget) }, artefato.titulo));
  const viva = vivas[pagina.id]?.();
  mostrar(pagina.artefatos[0], abas[0]);

  async function mostrar(artefato, aba) {
    for (const outra of abas) outra.setAttribute('aria-pressed', String(outra === aba));
    const legenda = el('p', { class: 'legenda' }, el('code', {}, artefato.arquivo), artefato.nota && ` ${artefato.nota}`);
    const caminho = `/artefato?arquivo=${encodeURIComponent(artefato.arquivo)}`;
    if (/\.(png|jpg)$/.test(artefato.arquivo)) return visor.replaceChildren(legenda, el('img', { src: caminho, alt: artefato.descricao }));
    const texto = await fetch(caminho).then((r) => (r.ok ? r.text() : 'Este arquivo não pôde ser lido.'), () => 'O caderno não respondeu. Confira se "npm run tela" continua rodando.');
    if (aba.getAttribute('aria-pressed') === 'true') visor.replaceChildren(legenda, el('pre', { tabindex: '0', 'aria-label': artefato.titulo }, ...texto.split('\n').map(linha)));
  }

  return el('div', { class: 'anexos' }, viva,
    el('section', { class: 'colado', 'aria-label': 'Artefatos' }, el('h3', {}, 'Artefatos'), el('div', { class: 'abas' }, ...abas), visor));
}

/** Título ganha peso. Linha que entrou, saiu, passou ou falhou ganha cor. O sinal no começo da linha continua dizendo o mesmo sem ela. */
function linha(texto) {
  const tipo = /^\s*(✔|✓|\+(?!\+))/.test(texto) ? 'bom' : /^\s*(✖|✘|-(?=[^\s-])|Error:)/.test(texto) ? 'ruim' : /^#{1,4} /.test(texto) ? 'titulo' : undefined;
  return el('span', { class: tipo }, `${texto}\n`);
}
