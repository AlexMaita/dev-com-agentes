---
name: triagem-de-manutencao
description: Classifica pedido de manutenção de condomínio por urgência e risco, com prazo e primeira providência. Use quando alguém colar um pedido ou reclamação de morador, perguntar o que atender primeiro, pedir para ordenar a fila do Zelo ou descrever vazamento, gás, choque, elevador, portão ou queda de material.
allowed-tools: Read Bash(node .claude/skills/triagem-de-manutencao/scripts/triar.ts *)
---

# Triagem de pedido de manutenção

## Passos

1. Rode o script. Ele procura sinais conhecidos no texto e nunca inventa um.
   - Um pedido: `node .claude/skills/triagem-de-manutencao/scripts/triar.ts "texto do pedido"`
   - A fila inteira: `node pedidos/src/cli.ts listar --situacao aberto --json | node .claude/skills/triagem-de-manutencao/scripts/triar.ts`
2. Olhe o campo `duvida`.
   - `false`: use o nível do script. Você pode subir o nível com um motivo escrito. Nunca desça.
   - `true`: o script não reconheceu nada, o que não quer dizer que não há risco. Leia [riscos.md](referencias/riscos.md) e decida pelo que pode acontecer com uma pessoa, não pelas palavras.
3. Se o nível for `emergencia`, leia a primeira providência em [riscos.md](referencias/riscos.md) antes de responder.
4. Se faltar o dado que muda o nível, faça uma pergunta só.

## Resposta

Uma linha por pedido: número, nível, prazo, motivo em até 12 palavras. Para emergência, a primeira providência vem antes de tudo.

## Limites

- Não conclua nem remova pedido. A triagem só lê.
- Não dê instrução de conserto em gás, eletricidade ou elevador. A providência é afastar as pessoas e chamar quem é habilitado.
- Não repita nome, telefone ou apartamento de morador na resposta.
