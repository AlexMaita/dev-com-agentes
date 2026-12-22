import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

export type Mensagem =
  | { role: 'system' | 'user'; content: string }
  | { role: 'assistant'; content: string; tool_calls?: ChamadaCrua[] }
  | { role: 'tool'; content: string; tool_call_id: string };
export interface ChamadaCrua { id: string; type: 'function'; function: { name: string; arguments: string } }
export interface Ferramenta { nome: string; descricao: string; esquema: object }
export interface PedidoAoModelo { mensagens: Mensagem[]; formato?: { nome: string; esquema: object }; ferramentas?: Ferramenta[]; maximo: number }
export interface RespostaDoModelo { texto: string; chamadas: ChamadaCrua[]; tokensEntrada: number; tokensSaida: number }
export type Modelo = (pedido: PedidoAoModelo) => Promise<RespostaDoModelo>;

export const NOME_DO_MODELO = process.env.LLM_MODEL || 'qwen3:4b-instruct';
const LIMITE_MS = 180_000;

/** Qualquer serviço no formato da OpenAI. Sem endereço configurado, o projeto usa as gravações. */
export function modeloLigado(url = process.env.LLM_BASE_URL, chave = process.env.LLM_API_KEY): Modelo | null {
  if (!url) return null;
  return async ({ mensagens, formato, ferramentas, maximo }) => {
    const corpo = {
      model: NOME_DO_MODELO, messages: mensagens, temperature: 0, seed: 42, max_tokens: maximo,
      ...(formato && { response_format: { type: 'json_schema', json_schema: { name: formato.nome, strict: true, schema: formato.esquema } } }),
      ...(ferramentas && { tools: ferramentas.map(({ nome, descricao, esquema }) => ({ type: 'function', function: { name: nome, description: descricao, parameters: esquema } })) }),
    };
    const ajuda = 'Confira LLM_BASE_URL e LLM_MODEL, ou apague LLM_BASE_URL para usar as gravações.';
    const resposta = await fetch(`${url.replace(/\/$/, '')}/chat/completions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(chave && { Authorization: `Bearer ${chave}` }) },
      body: JSON.stringify(corpo),
      signal: AbortSignal.timeout(LIMITE_MS),
    }).catch((erro: Error) => { throw new Error(`O modelo não respondeu (${erro.message}). ${ajuda}`); });
    if (!resposta.ok) throw new Error(`O modelo recusou o pedido com código ${resposta.status}. ${ajuda}`);
    const { choices, usage } = await resposta.json() as { choices: { message: { content?: string; tool_calls?: ChamadaCrua[] } }[]; usage?: { prompt_tokens: number; completion_tokens: number } };
    const { content, tool_calls } = choices[0]?.message ?? {};
    return { texto: (content ?? '').trim(), chamadas: tool_calls ?? [], tokensEntrada: usage?.prompt_tokens ?? 0, tokensSaida: usage?.completion_tokens ?? 0 };
  };
}

interface Gravacoes { modelo: string; gravadoEm: string; respostas: Record<string, RespostaDoModelo> }

/** A chave é o pedido inteiro: mudou a instrução, o dado ou o formato, a gravação não serve mais. */
const chaveDe = (pedido: PedidoAoModelo) => createHash('sha256').update(JSON.stringify(pedido)).digest('hex').slice(0, 16);
export const lerGravacoes = (arquivo: string): Gravacoes => JSON.parse(readFileSync(arquivo, 'utf8'));

export function modeloGravado(arquivo: string): Modelo {
  const { respostas } = lerGravacoes(arquivo);
  return async (pedido) => {
    const resposta = respostas[chaveDe(pedido)];
    if (!resposta) throw new Error('Não há gravação para este pedido. Ligue o Ollama e preencha LLM_BASE_URL no .env para gravar.');
    return resposta;
  };
}

/** Repassa ao modelo ligado e guarda cada resposta assim que chega, para uma queda não perder o que já foi feito. */
export function gravador(modelo: Modelo, arquivo: string): Modelo {
  const respostas = existsSync(arquivo) ? lerGravacoes(arquivo).respostas : {};
  return async (pedido) => {
    const chave = chaveDe(pedido);
    respostas[chave] ??= await modelo(pedido);
    const gravacoes: Gravacoes = { modelo: NOME_DO_MODELO, gravadoEm: new Date().toISOString().slice(0, 10), respostas };
    writeFileSync(arquivo, `${JSON.stringify(gravacoes, null, 1)}\n`);
    return respostas[chave];
  };
}
