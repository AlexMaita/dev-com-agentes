# Só para `pedidos/`

- A regra fica em `pedidos/src/servico.ts`. `api.ts` e `cli.ts` traduzem entrada e saída, e `armazenamento.ts` guarda.
- Requisito novo pede linha em `especificacoes/` e teste com o número dele no título.
- Toda escrita em arquivo passa por `armazenarEmArquivo`, que grava ao lado e renomeia.
- A página usa só a API, e texto de pedido entra por `textContent`.
