# 002. Plano

## O que muda

| Arquivo | Trabalho |
|---|---|
| `pedidos/src/armazenamento.ts` | ganha `armazenarEmArquivo`, com a mesma interface da memória |
| `pedidos/src/cli.ts` | lê os argumentos, chama o serviço e escolhe o código de saída |

`servico.ts` não muda. Se precisasse mudar, a separação da 001 estaria errada.

## Decisões

- **`parseArgs` do Node em vez de biblioteca.** São quatro comandos.
- **Escrever ao lado e renomear.** Gravar direto deixa meio arquivo se o processo cair (C3). Um banco resolveria isso e a concorrência, mas é peso demais para uma lista.
- **Validar o arquivo com o mesmo esquema.** Alguém pode editar à mão. Melhor parar com o caminho na tela do que gravar por cima (C4).

## Conferência com a constituição

Regra 2: nenhuma biblioteca nova. Regra 3: o terminal só traduz. Regra 4: as mensagens vêm do serviço, iguais às da API.
