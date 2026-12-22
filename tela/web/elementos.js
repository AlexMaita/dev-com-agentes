/** Cria um elemento. Texto entra sempre como texto, nunca como HTML. */
export function el(marca, atributos = {}, ...filhos) {
  const elemento = document.createElement(marca);
  for (const [nome, valor] of Object.entries(atributos)) {
    if (nome.startsWith('on')) elemento.addEventListener(nome.slice(2), valor);
    else if (valor !== undefined && valor !== false) elemento.setAttribute(nome, valor === true ? '' : valor);
  }
  elemento.append(...filhos.flat().filter((filho) => filho !== undefined && filho !== null && filho !== false));
  return elemento;
}

export async function pedir(caminho, corpo) {
  const opcoes = corpo && { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corpo) };
  const resposta = await fetch(caminho, opcoes).catch(() => { throw new Error('O caderno não respondeu. Confira se "npm run tela" continua rodando.'); });
  const conteudo = await resposta.json();
  if (!resposta.ok) throw new Error(conteudo.erro.mensagem);
  return conteudo;
}

export const aviso = (texto) => el('p', { class: 'erro', role: 'alert' }, texto);
export const data = (iso) => new Date(`${iso}T12:00:00`).toLocaleDateString('pt-BR');
