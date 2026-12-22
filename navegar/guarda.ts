export interface Chamada { nome: string; argumentos: Record<string, unknown> }
export interface Decisao { permitida: boolean; motivo: string }

/** Papéis que podem receber clique. Botão fica de fora: é ele que envia. */
const CLICAVEIS = new Set(['link', 'textbox', 'combobox', 'option', 'radio', 'checkbox']);
/** Nome em português do que o agente mais tenta clicar. Vai na recusa que o modelo lê. */
const NOMES: Record<string, string> = { button: 'botão', row: 'linha de tabela', heading: 'título' };
const CAMPOS = new Set(['textbox', 'combobox', 'radio', 'checkbox']);

/**
 * Última porta antes do navegador. Recebe a chamada pronta para o MCP e decide só por código, sem olhar a instrução nem o motivo do modelo.
 * O que não está previsto aqui é recusado, inclusive ferramenta nova que o servidor venha a ter.
 */
export function avaliar({ nome, argumentos }: Chamada, { paginas, retrato }: { paginas: string[]; retrato: string }): Decisao {
  const elemento = (alvo: unknown) => acharElemento(retrato, String(alvo ?? ''));

  switch (nome) {
    case 'browser_snapshot':
      return permitir('só leitura');
    case 'browser_navigate':
      return paginas.includes(String(argumentos.url)) ? permitir('página do roteiro') : recusar(`"${argumentos.url}" não está no roteiro. Páginas aceitas: ${paginas.join(' e ')}.`);
    case 'browser_fill_form': {
      const alvos = (argumentos.fields as { target?: string }[] | undefined ?? []).map(({ target }) => elemento(target));
      const errado = alvos.find((achado) => !achado || !CAMPOS.has(achado.papel));
      return alvos.length && errado === undefined && !alvos.includes(null) ? permitir('preencher não envia') : recusar('Há alvo que não é campo da página aberta. Use as referências do último retrato.');
    }
    case 'browser_click': {
      const achado = elemento(argumentos.target);
      if (!achado) return recusar('Esse alvo não está na página aberta. Use as referências do último retrato.');
      if (!CLICAVEIS.has(achado.papel)) return recusar(`${achado.nome ? `"${achado.nome}"` : `O alvo ${argumentos.target}`} é ${NOMES[achado.papel] ?? achado.papel}, e o agente só clica em ligação, campo e opção. Botão é com a pessoa. Se os campos estão prontos, termine.`);
      return permitir(`clique em ${achado.papel}`);
    }
    default:
      return recusar(`${nome} não faz parte deste roteiro.`);
  }
}

/**
 * Lê a linha do retrato do MCP, como `- button "Registrar pedido" [ref=e21]: texto`.
 * A referência só vale entre os atributos: uma página poderia escrever "[ref=e21]" dentro de um nome para se passar por outro elemento.
 */
export function acharElemento(retrato: string, ref: string): { papel: string; nome: string } | null {
  for (const linha of retrato.split('\n')) {
    const [, papel, nome = '', atributos = ''] = linha.match(/^\s*- '?(\w+)(?: "((?:[^"\\]|\\.)*)")?((?: \[[^\]]*\])*)/) ?? [];
    if (papel && atributos.split(' ').includes(`[ref=${ref}]`)) return { papel, nome };
  }
  return null;
}

const permitir = (motivo: string): Decisao => ({ permitida: true, motivo });
const recusar = (motivo: string): Decisao => ({ permitida: false, motivo });
