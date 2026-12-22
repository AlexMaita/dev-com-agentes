# 001. Plano

## Camadas

| Arquivo | Trabalho |
|---|---|
| `pedidos/src/pedido.ts` | formato do pedido, limites dos campos e os dois erros de regra |
| `pedidos/src/servico.ts` | registrar, listar, concluir e remover |
| `pedidos/src/armazenamento.ts` | guardar em memória ou em arquivo |
| `pedidos/src/api.ts` | HTTP: rotas, limites, origem, tradução de erro em código |
| `pedidos/web/` | página que usa a API |

O serviço recebe o armazenamento e o relógio por parâmetro. O teste troca os dois.

## Decisões

- **`node:http` sem framework.** São cinco rotas. Um framework esconderia limite de corpo e checagem de origem, que são parte do que se quer mostrar.
- **Zod.** Única biblioteca. O mesmo esquema valida a API, o terminal e o arquivo lido do disco.
- **Memória na API.** A demonstração recomeça limpa. O arquivo entra na 002, com a mesma interface.
- **Número em sequência, guardado junto com a lista.** `maior + 1` reaproveitaria o número do último removido (P7). Um UUID resolveria, mas ninguém dita um UUID ao zelador.
- **`POST /pedidos/:numero/conclusao` em vez de `PATCH`.** A única mudança permitida é concluir. Um `PATCH` aberto convidaria a mudar o resto.

## Contrato

| Chamada | Sucesso | Erros |
|---|---|---|
| `POST /pedidos` | 201 com o pedido | 400, 403, 413 |
| `GET /pedidos?situacao=aberto` | 200 com a lista | 400 |
| `POST /pedidos/:numero/conclusao` | 200 com o pedido | 403, 404 |
| `DELETE /pedidos/:numero` | 204 | 403, 404 |

Erro: `{ "erro": { "codigo", "mensagem", "campos" } }`. `campos` só aparece em P2.

## Conferência com a constituição

Regra 2: uma biblioteca, com motivo. Regra 3: a API não decide nada além de formato. Regra 6: a página não remove, e o rascunho (P12) não envia sozinho.
