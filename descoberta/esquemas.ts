import { z } from 'zod';

const nota = z.int().min(1).max(5);

export const Lacunas = z.object({
  lacunas: z.array(z.object({
    pergunta: z.string(),
    porque: z.string(),
    quemResponde: z.enum(['sindico', 'zelador', 'morador', 'prestador']),
    impacto: z.enum(['alto', 'medio', 'baixo']),
  })).min(5).max(8),
  casos: z.array(z.object({
    situacao: z.string(),
    estado: z.enum(['vazio', 'carregando', 'erro', 'sucesso', 'parcial']),
    tela: z.string(),
  })).min(5).max(8),
});

export const Fluxo = z.object({
  passos: z.array(z.object({ id: z.string(), tipo: z.enum(['inicio', 'acao', 'decisao', 'falha', 'fim']), texto: z.string() })).min(7).max(14),
  ligacoes: z.array(z.object({ de: z.string(), para: z.string(), quando: z.string() })).min(6).max(24),
});

export const Mensagens = z.object({
  mensagens: z.array(z.object({ codigo: z.string(), titulo: z.string(), texto: z.string(), botao: z.string() })).min(1).max(12),
});

export const Backlog = z.object({
  itens: z.array(z.object({ titulo: z.string(), historia: z.string(), retornos: z.array(z.string()).min(1), impacto: nota, esforco: nota })).min(5).max(8),
});

export type Lacunas = z.infer<typeof Lacunas>;
export type Fluxo = z.infer<typeof Fluxo>;
export type Mensagens = z.infer<typeof Mensagens>;
export type Backlog = z.infer<typeof Backlog>;

/*
 * O esquema garante a forma. As funções abaixo conferem o que a forma não alcança.
 * Cada uma devolve a lista de problemas em frases que voltam para o modelo na tentativa seguinte.
 */

export function conferirLacunas({ lacunas, casos }: Lacunas): string[] {
  return [
    ...lacunas.filter(({ pergunta }) => !pergunta.trim().endsWith('?')).map(({ pergunta }) => `"${pergunta}" não termina com ponto de interrogação.`),
    ...repetidos(lacunas.map(({ pergunta }) => pergunta)).map((pergunta) => `A pergunta "${pergunta}" está repetida.`),
    ...(new Set(casos.map(({ estado }) => estado)).size < 3 ? ['Os casos usam menos de 3 estados diferentes.'] : []),
    ...(lacunas.some(({ impacto }) => impacto === 'alto') ? [] : ['Nenhuma lacuna tem impacto alto. Diga qual delas impede o começo do trabalho.']),
  ];
}

export function conferirFluxo({ passos, ligacoes }: Fluxo): string[] {
  const ids = new Set(passos.map(({ id }) => id));
  const saidas = (id: string) => ligacoes.filter(({ de }) => de === id);
  const doTipo = (tipo: string) => passos.filter((p) => p.tipo === tipo);
  const inicio = doTipo('inicio')[0]?.id;

  const alcancados = new Set(inicio ? [inicio] : []);
  for (const id of alcancados) for (const { para } of saidas(id)) alcancados.add(para);
  const perdidos = inicio ? passos.filter(({ id }) => !alcancados.has(id)) : [];
  // Uma ligação esquecida deixa todos os passos seguintes fora do caminho. Apontar só o primeiro diz ao modelo onde mexer.
  const semChegada = perdidos.filter(({ id }) => !ligacoes.some(({ para }) => para === id));

  return [
    ...repetidos(passos.map(({ id }) => id)).map((id) => `O id "${id}" aparece em dois passos.`),
    ...(doTipo('inicio').length === 1 ? [] : [`O fluxo precisa de 1 passo do tipo inicio e tem ${doTipo('inicio').length}.`]),
    ...(doTipo('fim').length ? [] : ['Falta um passo do tipo fim.']),
    ...(doTipo('falha').length >= 2 ? [] : [`O fluxo precisa de 2 passos do tipo falha e tem ${doTipo('falha').length}.`]),
    ...ligacoes.flatMap(({ de, para }) => [de, para]).filter((id) => !ids.has(id)).map((id) => `Uma ligação cita "${id}", que não está em passos.`),
    ...doTipo('decisao').filter(({ id }) => saidas(id).length < 2).map(({ id }) => `A decisão "${id}" tem ${saidas(id).length} saída. Acrescente outra ligação saindo dela ou mude o tipo para "acao".`),
    ...doTipo('decisao').flatMap(({ id }) => saidas(id)).filter(({ quando }) => !quando.trim()).map(({ de, para }) => `A ligação de "${de}" para "${para}" sai de uma decisão e está com "quando" vazio.`),
    ...passos.filter(({ id, tipo }) => tipo !== 'fim' && !saidas(id).length).map(({ id }) => `Quem chega em "${id}" fica preso, porque não há saída.`),
    ...semChegada.map(({ id }) => `Nenhuma ligação chega em "${id}". Acrescente uma, saindo do passo que vem antes dele.`),
    ...(semChegada.length ? [] : perdidos.map(({ id }) => `Nenhum caminho leva do início até "${id}".`)),
    ...passos.filter(({ texto }) => texto.length > 60).map(({ id }) => `O texto de "${id}" passa de 60 caracteres.`),
  ];
}

const LIMITES = { titulo: 40, texto: 120, botao: 20 } as const;
const CULPA = /\b(?:inválid[oa]s?|incorret[oa]s?|você (?:errou|esqueceu)|falhas?|erros?)(?!\p{L})/iu;

export function conferirMensagens({ mensagens }: Mensagens, codigos: string[]): string[] {
  const recebidos = mensagens.map(({ codigo }) => codigo);
  return [
    ...codigos.filter((codigo) => !recebidos.includes(codigo)).map((codigo) => `Falta a mensagem de ${codigo}.`),
    ...recebidos.filter((codigo) => !codigos.includes(codigo)).map((codigo) => `O código ${codigo} não está na lista de falhas.`),
    ...repetidos(recebidos).map((codigo) => `${codigo} tem duas mensagens.`),
    ...mensagens.flatMap((mensagem) => Object.entries(LIMITES).flatMap(([campo, limite]) => {
      const texto = mensagem[campo as keyof typeof LIMITES];
      const culpa = texto.match(CULPA)?.[0];
      return [
        ...(texto.length > limite ? [`O ${campo} de ${mensagem.codigo} tem ${texto.length} caracteres e o limite é ${limite}.`] : []),
        ...(culpa ? [`O ${campo} de ${mensagem.codigo} usa "${culpa}", que está proibido.`] : []),
        ...(texto.includes('!') ? [`O ${campo} de ${mensagem.codigo} tem ponto de exclamação.`] : []),
      ];
    })),
  ];
}

export function conferirBacklog({ itens }: Backlog, retornos: string[]): string[] {
  const citados = itens.flatMap((item) => item.retornos);
  return [
    ...[...new Set(citados)].filter((id) => !retornos.includes(id)).map((id) => `O retorno ${id} não existe na lista.`),
    ...retornos.filter((id) => !citados.includes(id)).map((id) => `O retorno ${id} não está em nenhum item.`),
    ...itens.filter(({ historia }) => !/^Como .+, quero .+, para .+/i.test(historia)).map(({ titulo }) => `A história de "${titulo}" não segue o modelo "Como..., quero..., para...".`),
  ];
}

const repetidos = (textos: string[]) => [...new Set(textos.filter((texto, i) => textos.indexOf(texto) !== i))];
