import type { Armazenamento } from './armazenamento.ts';
import { NovoPedido, PedidoInexistente, PedidoRecusado, SITUACOES } from './pedido.ts';
import type { Pedido, Situacao } from './pedido.ts';

export type Servico = ReturnType<typeof criarServico>;

/** Todas as regras dos pedidos. A API e o terminal só traduzem o que chega e o que sai. */
export function criarServico(armazenamento: Armazenamento, agora = () => new Date()) {
  const achar = (pedidos: Pedido[], numero: number) => {
    const pedido = pedidos.find((p) => p.numero === numero);
    if (!pedido) throw new PedidoInexistente(numero);
    return pedido;
  };

  return {
    registrar(entrada: unknown): Pedido {
      const lido = NovoPedido.safeParse(entrada);
      if (!lido.success) throw new PedidoRecusado('O pedido não foi registrado. Corrija os campos indicados.', motivos(lido.error));
      const { proximo, pedidos } = armazenamento.ler();
      const pedido: Pedido = { numero: proximo, ...lido.data, situacao: 'aberto', criadoEm: agora().toISOString(), concluidoEm: null };
      armazenamento.gravar({ proximo: proximo + 1, pedidos: [...pedidos, pedido] });
      return pedido;
    },

    listar(situacao?: string): Pedido[] {
      if (situacao !== undefined && !SITUACOES.includes(situacao as Situacao)) {
        throw new PedidoRecusado(`A situação "${situacao}" não existe. Use ${SITUACOES.join(' ou ')}.`);
      }
      return armazenamento.ler().pedidos
        .filter((p) => situacao === undefined || p.situacao === situacao)
        .sort((a, b) => b.numero - a.numero);
    },

    concluir(numero: number): Pedido {
      const caderno = armazenamento.ler();
      const pedido = achar(caderno.pedidos, numero);
      if (pedido.situacao === 'concluido') return pedido;
      const concluido: Pedido = { ...pedido, situacao: 'concluido', concluidoEm: agora().toISOString() };
      armazenamento.gravar({ ...caderno, pedidos: caderno.pedidos.map((p) => (p === pedido ? concluido : p)) });
      return concluido;
    },

    remover(numero: number): void {
      const caderno = armazenamento.ler();
      const pedido = achar(caderno.pedidos, numero);
      armazenamento.gravar({ ...caderno, pedidos: caderno.pedidos.filter((p) => p !== pedido) });
    },
  };
}

function motivos(erro: { issues: { path: PropertyKey[]; code?: string; message: string; keys?: string[] }[] }): Record<string, string> {
  const campos: Record<string, string> = {};
  for (const { path, code, message, keys } of erro.issues) {
    if (code === 'unrecognized_keys') for (const chave of keys ?? []) campos[chave] = 'Este campo não existe. Retire-o.';
    else campos[String(path[0] ?? 'pedido')] ??= path.length ? message : 'Envie um objeto com "titulo" e "local".';
  }
  return campos;
}
