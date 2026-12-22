const $ = (seletor) => document.querySelector(seletor);
const formulario = $('#registrar');
const CAMPOS = ['titulo', 'local', 'descricao'];

async function chamar(caminho, opcoes) {
  let resposta;
  try {
    resposta = await fetch(caminho, opcoes);
  } catch {
    throw { mensagem: 'O Zelo não respondeu. Confira se ele está ligado e tente de novo.' };
  }
  const corpo = await resposta.json();
  if (!resposta.ok) throw corpo.erro;
  return corpo;
}

function avisar(texto, falha = false) {
  $('#recado').textContent = texto;
  $('#recado').classList.toggle('falha', falha);
}

const filtro = () => $('#filtro input:checked').value;

async function mostrarLista() {
  const situacao = filtro();
  const pedidos = await chamar(`/pedidos${situacao && `?situacao=${situacao}`}`);
  $('#lista').replaceChildren(...pedidos.map(desenhar));
  if (!pedidos.length) avisar('Nenhum pedido nesta lista.');
}

function desenhar({ numero, titulo, local, descricao, situacao, concluidoEm }) {
  const item = $('#modelo-pedido').content.cloneNode(true).querySelector('li');
  const feito = situacao === 'concluido';
  item.classList.toggle('feito', feito);
  item.querySelector('.etiqueta').textContent = numero;
  item.querySelector('h3').textContent = titulo;
  item.querySelector('.onde').textContent = feito ? `${local}. Concluído em ${new Date(concluidoEm).toLocaleDateString('pt-BR')}` : local;
  item.querySelector('.descricao').textContent = descricao;
  const botao = item.querySelector('.concluir');
  if (feito) botao.remove();
  else {
    botao.setAttribute('aria-label', `Concluir pedido ${numero}: ${titulo}`);
    botao.addEventListener('click', () => ocupar(botao, async () => {
      await chamar(`/pedidos/${numero}/conclusao`, { method: 'POST' });
      await mostrarLista();
      avisar(`Pedido ${numero} concluído.`);
      $('#filtro input:checked').focus();
    }));
  }
  return item;
}

/** Desliga o botão enquanto espera, para um clique duplo não registrar duas vezes. */
async function ocupar(botao, acao) {
  botao.disabled = true;
  try {
    await acao();
  } catch (erro) {
    if (!erro.mensagem) throw erro;
    avisar(erro.mensagem, true);
    mostrarErros(erro.campos);
  } finally {
    botao.disabled = false;
  }
}

function mostrarErros(campos = {}) {
  for (const campo of CAMPOS) {
    $(`#erro-${campo}`).textContent = campos[campo] ?? '';
    $(`#${campo}`).setAttribute('aria-invalid', String(campo in campos));
  }
  const primeiro = CAMPOS.find((campo) => campo in campos);
  if (primeiro) $(`#${primeiro}`).focus();
}

function preencherRascunho() {
  const rascunho = new URLSearchParams(location.hash.slice(1));
  if (!rascunho.has('rascunho')) return;
  for (const campo of CAMPOS) $(`#${campo}`).value = rascunho.get(campo) ?? '';
  $('#aviso-rascunho').hidden = false;
}

formulario.addEventListener('submit', (evento) => {
  evento.preventDefault();
  mostrarErros();
  ocupar(formulario.querySelector('button'), async () => {
    const dados = Object.fromEntries(new FormData(formulario));
    const { numero } = await chamar('/pedidos', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(dados) });
    formulario.reset();
    $('#aviso-rascunho').hidden = true;
    if (filtro() === 'concluido') $('#filtro input[value=aberto]').checked = true;
    await mostrarLista();
    avisar(`Pedido ${numero} registrado.`);
  });
});
$('#filtro').addEventListener('change', () => ocupar(formulario.querySelector('button'), async () => { avisar(''); await mostrarLista(); }));

preencherRascunho();
ocupar(formulario.querySelector('button'), mostrarLista);
