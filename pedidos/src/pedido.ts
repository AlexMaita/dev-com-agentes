import { z } from 'zod';

export const SITUACOES = ['aberto', 'concluido'] as const;

const texto = (nome: string, minimo: number, maximo: number) =>
  z.string(`Preencha ${nome}.`).trim()
    .min(minimo, `Escreva ${nome} com pelo menos ${minimo} caracteres.`)
    .max(maximo, `Encurte ${nome} para até ${maximo} caracteres.`);

export const NovoPedido = z.strictObject({
  titulo: texto('o título', 3, 80),
  local: texto('o local', 2, 60),
  descricao: texto('a descrição', 0, 500).default(''),
});

export const Pedido = NovoPedido.extend({
  numero: z.int().positive(),
  situacao: z.enum(SITUACOES),
  criadoEm: z.iso.datetime(),
  concluidoEm: z.iso.datetime().nullable(),
});

/** Guarda o próximo número junto com a lista, para uma remoção não devolver o número ao uso. */
export const Caderno = z.strictObject({ proximo: z.int().positive(), pedidos: z.array(Pedido) });

export type Pedido = z.infer<typeof Pedido>;
export type Caderno = z.infer<typeof Caderno>;
export type Situacao = (typeof SITUACOES)[number];

/** O que a pessoa pediu não pode ser aceito. `campos` diz o motivo de cada campo recusado. */
export class PedidoRecusado extends Error {
  readonly campos: Record<string, string>;

  constructor(mensagem: string, campos: Record<string, string> = {}) {
    super(mensagem);
    this.campos = campos;
  }
}

export class PedidoInexistente extends Error {
  constructor(numero: number) {
    super(`O pedido ${numero} não existe. Confira o número na lista.`);
  }
}
