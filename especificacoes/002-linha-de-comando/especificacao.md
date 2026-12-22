# 002. Linha de comando

**Situação:** implementada. **Depende de:** 001.

## Para quê

Quando o computador da portaria está sem navegador ou alguém quer automatizar, o zelador usa o terminal. As regras são as mesmas da 001. Os pedidos ficam num arquivo, para sobreviver ao desligar.

## Requisitos

- **C1. Mesmas regras.** Quando um comando é usado, o sistema deve aplicar a mesma regra da API, na mesma camada de serviço.
- **C2. Guardar entre execuções.** Quando um comando termina, o sistema deve deixar o resultado no arquivo para o próximo.
- **C3. Gravação inteira ou nenhuma.** Quando a gravação falha no meio, o sistema deve manter o arquivo anterior intacto.
- **C4. Arquivo estragado.** Quando o arquivo não pode ser lido, o sistema deve parar, dizer qual é o arquivo e não gravar por cima.
- **C5. Saída para programa.** Quando recebe `--json`, o sistema deve escrever só JSON na saída.
- **C6. Código de saída.** Quando dá certo, o sistema deve sair com 0. Quando a regra recusa, com 1. Quando o comando está errado, com 2 e a ajuda.

## Esclarecimentos

| Pergunta | Resposta |
|---|---|
| Onde fica o arquivo? | Em `pedidos/.dados/pedidos.json`, ou no caminho da variável `ZELO_ARQUIVO`. |
| Dois terminais ao mesmo tempo? | Vale a última gravação. O arquivo nunca fica pela metade, mas um dos dois pedidos pode se perder. Aceito nesta entrega. |
| A API usa o mesmo arquivo? | Não. Ela continua em memória. |

## Fora do escopo

Trava entre processos, edição de pedido e importação.
