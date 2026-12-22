# Plano de testes ponta a ponta

Escrito em 22/12/2026, depois da exploração pelo MCP do Playwright. As transcrições estão em [`exploracao/`](exploracao/). Cada cenário começa do zero.

## Quadro de pedidos, porta 4233

| Nº | Cenário | Passos | Conferir | Requisito |
|---|---|---|---|---|
| 1 | Registrar | Preencher título e local. Registrar | "Pedido N registrado", o pedido na lista e os campos vazios | P1, P11 |
| 2 | Registrar vazio | Apertar Registrar | Motivo ao lado de cada campo, foco no título, lista igual | P2, P11 |
| 3 | Concluir | Registrar. Concluir. Filtrar os concluídos | Sai dos abertos e aparece nos concluídos com a data de hoje, sem recarregar | P5, P11 |
| 4 | Rascunho | Abrir com `#rascunho=1`. Registrar | Campos cheios, aviso visível e nada registrado até o clique | P12 |

## Entrada, porta 4232

| Nº | Cenário | Passos | Conferir |
|---|---|---|---|
| 5 | Página protegida | Abrir `/painel` sem sessão | Vai para Entrar |
| 6 | Cadastro | Preencher e enviar | Crachá com nome, e-mail e validade |
| 7 | Sair | Cadastrar. Sair. Voltar ao `/painel` | Vai para Entrar, também pelo botão Voltar |
| 8 | Senha errada | Cadastrar. Sair. Entrar com outra senha. Entrar com e-mail sem cadastro | A mesma mensagem nos dois casos |
| 9 | Muitas tentativas | Errar a senha três vezes. Tentar de novo | A quarta pede para esperar |

## Apresentação, porta 4231

| Nº | Cenário | Passos | Conferir | Requisito |
|---|---|---|---|---|
| 10 | Primeira tela | Abrir em 375 por 667 | Título e ligação visíveis sem rolar. A ligação abre o quadro | A1 |
| 11 | Perigo | Trocar a escolha pelas setas do teclado | Providência e telefone mudam | A3 |
| 12 | Três tamanhos | Abrir em 375, 768 e 1280 | Sem rolagem lateral e sem pedido para fora | critérios do PRD |

## Caderno de obra, porta 4231

| Nº | Cenário | Passos | Conferir |
|---|---|---|---|
| 13 | Todas as folhas | Abrir cada folha e cada artefato | Conteúdo carregado e console sem erro |
| 14 | Limpeza | Escrever um nome e um telefone. Limpar | O texto volta sem os dois |
| 15 | Rascunho do agente | Na folha 6, conferir o rascunho. Registrar | Campos cheios com o que o agente leu, e nada registrado até o clique (P12) |

## O que a exploração mostrou de diferente do esperado

| O que apareceu | Decisão |
|---|---|
| Ao concluir o último pedido aberto, "Nenhum pedido nesta lista" apagava "Pedido 1 concluído" | Defeito do produto. A ordem dos dois avisos foi trocada em `quadro.js`, e o cenário 3 confere o aviso |
| Na entrada há dois elementos com papel `alert`: o do formulário e o que o Next usa para anunciar a troca de página | Conferir a mensagem pelo texto, não só pelo papel |
