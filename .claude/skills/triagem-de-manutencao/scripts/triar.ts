import { readFileSync } from 'node:fs';

export const NIVEIS = ['planejado', 'normal', 'urgente', 'emergencia'] as const;
export type Nivel = (typeof NIVEIS)[number];
export interface Triagem { nivel: Nivel; prazo: string; sinais: { risco: string; trecho: string }[]; duvida: boolean }

const PRAZOS: Record<Nivel, string> = { emergencia: 'agora', urgente: 'hoje', normal: 'até 7 dias', planejado: 'próxima revisão mensal' };

/** Cada regra olha uma frase inteira, por isso os dois lados de "água" e "quadro de luz" podem vir em qualquer ordem. */
const REGRAS: [nivel: Nivel, risco: string, padrao: RegExp][] = [
  ['emergencia', 'gás', /cheiro (?:\p{L}+ )?(?:de|a) gás|(?:gás|botijão).*vaza|vaza.*(?:gás|botijão)/u],
  ['emergencia', 'fogo', /faísca|fumaça|fogo|cheiro de queimado|pegando fogo|curto.circuito/u],
  ['emergencia', 'choque', /choque|fio (?:solto|caído|desencapado|exposto)|água.*(?:quadro de luz|quadro elétrico|tomada)|(?:quadro de luz|quadro elétrico|tomada).*água/u],
  ['emergencia', 'pessoa presa', /pres[oa]s? (?:n[oa]|dentro)/u],
  ['emergencia', 'queda de material', /(?:reboco|pedaço|azulejo|vidro|galho|telha|fachada|marquise).*(?:cain|caiu|despenc)/u],
  ['urgente', 'acesso', /(?:portão|porta|fechadura|cancela).*(?:trava(?:d|r)|abert|não (?:fecha|tranca|abre))/u],
  ['urgente', 'água', /vazamento|vazando|alagad|poça|inunda|infiltra|sem água/u],
  ['urgente', 'elevador', /elevador.*(?:parad|parou|quebr|trava|barulho)/u],
  ['urgente', 'rota de fuga', /luz de emergência|extintor|mangueira de incêndio|porta corta.fogo|corrimão|degrau (?:solto|quebrado)/u],
  ['planejado', 'aparência', /pintura|pintar|jardim|plantas?(?!\p{L})|encardid|desbotad|descascand|decora|seria bom/u],
];
const NEGACAO = /(?:\bsem|\bnão (?:há|tem)|\bnenhum[a]?)\s+(?:\p{L}+\s+)?$/u;

/** Triagem por palavras. Vale o sinal mais grave. Sem sinal nenhum, responde "normal" e avisa que está em dúvida. */
export function triar(texto: string): Triagem {
  const frase = texto.normalize('NFC').toLowerCase();
  const sinais = REGRAS.flatMap(([nivel, risco, padrao]) => {
    const achado = frase.match(padrao);
    if (!achado || (NEGACAO.test(frase.slice(0, achado.index)) && !achado[0].startsWith('sem'))) return [];
    return [{ nivel, risco, trecho: achado[0] }];
  });
  const nivel = sinais[0]?.nivel ?? 'normal';
  return { nivel, prazo: PRAZOS[nivel], sinais: sinais.map(({ risco, trecho }) => ({ risco, trecho })), duvida: !sinais.length };
}

interface PedidoAberto { numero: number; titulo: string; local: string; descricao: string }

if (import.meta.main) {
  const [texto] = process.argv.slice(2);
  if (texto) console.log(JSON.stringify(triar(texto), null, 2));
  else {
    const pedidos: PedidoAberto[] = JSON.parse(readFileSync(0, 'utf8'));
    const triados = pedidos.map(({ numero, titulo, local, descricao }) => ({ numero, titulo, ...triar(`${titulo}. ${local}. ${descricao}`) }));
    triados.sort((a, b) => NIVEIS.indexOf(b.nivel) - NIVEIS.indexOf(a.nivel) || a.numero - b.numero);
    console.log(JSON.stringify(triados, null, 2));
  }
}
