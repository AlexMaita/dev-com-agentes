/** Trocas na ordem em que são feitas: o CPF sem pontos vem antes do telefone, que também é uma fila de números. */
const DADOS_PESSOAIS: [etiqueta: string, padrao: RegExp][] = [
  ['e-mail', /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g],
  ['CPF', /(?<!\d)\d{3}\.?\d{3}\.?\d{3}-?\d{2}(?!\d)/g],
  ['telefone', /(?<!\d)(?:\+?55 ?)?(?:\(\d{2}\) ?|\d{2} )?9 ?\d{4}[- ]?\d{4}(?!\d)/g],
  ['placa', /\b[A-Z]{3}-?\d[A-Z\d]\d{2}\b/gi],
  // Número do apartamento identifica a família tanto quanto o nome.
  ['unidade', /\b(?:apartamento|apto|ap|interfone|unidade|casa)\.? ?(?:n[ºo°]? ?)?\d{1,4}(?: ?[A-Z])?\b(?:,? (?:torre|bloco) [A-Z\d]+)?/gi],
  ['unidade', /(?<=\bd[oa] )\d{2,4}[A-Z]?\b(?! ?(?:reais|dias?|horas?|h\b|anos?))/g],
  ['unidade', /(?<=\[nome\],? )\d{2,4}[A-Z]?\b/g],
];
// Só depois de uma apresentação ou despedida. Em outro lugar, palavra com maiúscula costuma ser rua ou começo de frase.
const APRESENTACAO = /((?:[Mm]eu nome é|[Mm]e chamo|[Aa]qui é [oa]|[Ss]ou [oa]|[Ff]alar com|[Aa]tt,?|[Dd]on[ao]|[Ss]eu)\s+)(\p{Lu}[\p{L}']+(?:\s+(?:(?:d[aeo]s?|e)\s+)?\p{Lu}[\p{L}']+)*)/gu;

const ENFEITES: [RegExp, string][] = [
  [/\p{Extended_Pictographic}[\u{1F3FB}-\u{1F3FF}\uFE0F]?/gu, ''],
  [/\b(?:k{3,}|(?:rs){2,}|(?:ha){2,})\b/gi, ''],
  [/([!?.])\1+/g, '$1'],
  [/^(?:\s*(?:oi+|olá|gente|bom dia|boa tarde|boa noite)\s*[,.!?]*)+/i, ''],
  [/\s+/g, ' '],
];

export interface Limpo { texto: string; retirados: string[] }

/** Tira dado pessoal e enfeite. `moradores` é o cadastro do condomínio, que pega o nome solto no fim da mensagem. */
export function limpar(texto: string, moradores: string[] = []): Limpo {
  const retirados: string[] = [];
  const trocar = (etiqueta: string) => { retirados.push(etiqueta); return `[${etiqueta}]`; };

  let limpo = texto.normalize('NFC').replace(APRESENTACAO, (_, antes: string) => antes + trocar('nome'));
  for (const nome of moradores) limpo = limpo.replace(new RegExp(`(?<!\\p{L})${escapar(nome)}(?!\\p{L})`, 'giu'), () => trocar('nome'));
  for (const [etiqueta, padrao] of DADOS_PESSOAIS) limpo = limpo.replace(padrao, () => trocar(etiqueta));
  for (const [padrao, troca] of ENFEITES) limpo = limpo.replace(padrao, troca);
  return { texto: limpo.trim(), retirados };
}

export interface Retorno { id: string; texto: string }

/** Prepara os retornos para o modelo: limpa, junta os repetidos e descarta o que ficou sem conteúdo. */
export function prepararRetornos(brutos: Retorno[], moradores: string[]) {
  const limpos: (Retorno & { retirados: string[]; repetidos: string[] })[] = [];
  const descartados: string[] = [];
  for (const { id, texto } of brutos) {
    const { texto: limpo, retirados } = limpar(texto, moradores);
    const igual = limpos.find((l) => l.texto.toLowerCase() === limpo.toLowerCase());
    if (igual) igual.repetidos.push(id);
    else if ((limpo.match(/\p{L}{3,}/gu) ?? []).length < 3) descartados.push(id);
    else limpos.push({ id, texto: limpo, retirados, repetidos: [] });
  }
  return { limpos, descartados };
}

/** Última barreira antes do modelo. Se algo ainda parece dado pessoal, a cadeia para em vez de enviar. */
export function exigirLimpo(texto: string, moradores: string[]) {
  const { retirados } = limpar(texto, moradores);
  if (retirados.length) throw new Error(`O texto ainda tem ${[...new Set(retirados)].join(', ')}. Nada foi enviado ao modelo. Ajuste descoberta/limpar.ts e rode de novo.`);
}

const escapar = (texto: string) => texto.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
