import { readFileSync } from 'node:fs';
import { z } from 'zod';
import type { Mensagem, Modelo } from '../comum/modelo.ts';

const TENTATIVAS = 3;

export interface Resultado<T> {
  prompt: string;
  versao: number;
  /** Falso quando as tentativas acabaram e uma pessoa precisa rever os problemas da última. */
  aprovado: boolean;
  tentativas: { problemas: string[] }[];
  saida: T;
}

/** Lê o prompt versionado e preenche os espaços marcados com chaves duplas. */
export function montarPrompt(arquivo: string, dados: Record<string, string>) {
  const [, cabecalho = '', corpo = ''] = readFileSync(new URL(`prompts/${arquivo}`, import.meta.url), 'utf8').split(/^---\r?\n/m);
  const campo = (nome: string) => Number(cabecalho.match(new RegExp(`^${nome}: (\\d+)`, 'm'))?.[1]);
  const texto = corpo.replaceAll('\r\n', '\n').trim().replace(/\{\{(\w+)\}\}/g, (_, nome: string) => {
    const valor = dados[nome];
    if (valor === undefined) throw new Error(`O prompt ${arquivo} pede "${nome}", que não foi informado.`);
    return valor;
  });
  return { texto, versao: campo('versao'), maximo: campo('maximo') };
}

/** Pede, confere e, se houver problema, devolve a lista ao modelo. Depois de três tentativas, fica com a última e avisa. */
export async function rodarEtapa<T>(modelo: Modelo, arquivo: string, dados: Record<string, string>, esquema: z.ZodType<T>, conferir: (saida: T) => string[]): Promise<Resultado<T>> {
  const { texto, versao, maximo } = montarPrompt(arquivo, dados);
  const formato = { nome: arquivo.replace(/^\d-|\.md$/g, ''), esquema: z.toJSONSchema(esquema) };
  const pedido: Mensagem = { role: 'user', content: texto };
  let mensagens: Mensagem[] = [pedido];
  const tentativas: { problemas: string[] }[] = [];
  let saida: T | undefined;

  while (tentativas.length < TENTATIVAS) {
    const resposta = await modelo({ mensagens, formato, maximo });
    const lido = ler(resposta.texto, esquema);
    const problemas = lido.success ? conferir(lido.data) : lido.problemas;
    if (lido.success) saida = lido.data;
    tentativas.push({ problemas });
    if (!problemas.length) break;
    // Só a última resposta volta. Com todas, o pedido inicial sairia da memória do modelo, que é de 4.096 tokens.
    mensagens = [
      pedido,
      { role: 'assistant', content: resposta.texto },
      { role: 'user', content: `A conferência achou estes problemas:\n${problemas.map((p) => `- ${p}`).join('\n')}\nCorrija só isso e devolva o JSON inteiro.` },
    ];
  }
  if (saida === undefined) throw new Error(`Nenhuma resposta de ${arquivo} veio no formato pedido. Último problema: ${tentativas.at(-1)?.problemas[0]}`);
  return { prompt: arquivo, versao, aprovado: !tentativas.at(-1)!.problemas.length, tentativas, saida };
}

function ler<T>(texto: string, esquema: z.ZodType<T>): { success: true; data: T } | { success: false; problemas: string[] } {
  let json: unknown;
  try {
    json = JSON.parse(texto);
  } catch {
    return { success: false, problemas: ['A resposta não é um JSON completo.'] };
  }
  const lido = esquema.safeParse(json);
  return lido.success ? lido : { success: false, problemas: lido.error.issues.map(({ path, message }) => `${path.join('.') || 'resposta'}: ${message}`) };
}
