# Exploração: quadro de pedidos

Transcrição resumida de 2026-12-22, gerada por `npm run explorar -- testes/exploracao/quadro.json`. O código é o que a ferramenta devolveu.

## 1. Abrir o quadro vazio

`browser_navigate` `{"url":"http://127.0.0.1:4233/"}`

```js
await page.goto('http://127.0.0.1:4233/');
```

```yaml
- heading "Quadro de pedidos" [level=1] [ref=e4]
- heading "Registrar pedido" [level=2] [ref=e8]
- textbox "Título" [required] [ref=e11]
- textbox "Local" [required] [ref=e14]
- textbox "Descrição (opcional)" [ref=e17]
- button "Registrar pedido" [ref=e19]
- heading "Pedidos" [level=2] [ref=e21]
- radio "Abertos" [checked] [ref=e25]
- radio "Concluídos" [ref=e27]
- radio "Todos" [ref=e29]
- status [ref=e30]: Nenhum pedido nesta lista.
```

## 2. Registrar sem preencher nada, para ver os erros

`browser_click` `{"target":"@button Registrar pedido"}`

```js
await page.getByRole('button', { name: 'Registrar pedido' }).click();
```

```yaml
- textbox "Título" [invalid] [required] [ref=e11]
- paragraph [ref=e12]: Escreva o título com pelo menos 3 caracteres.
- textbox "Local" [invalid] [required] [ref=e14]
- paragraph [ref=e15]: Escreva o local com pelo menos 2 caracteres.
- textbox "Descrição (opcional)" [ref=e17]
- status [ref=e30]: O pedido não foi registrado. Corrija os campos indicados.
```

## 3. Preencher título e local

`browser_fill_form` `{"fields":[{"name":"Título","type":"textbox","target":"@textbox Título","value":"Lâmpada queimada"},{"name":"Local","type":"textbox","target":"@textbox Local","value":"Garagem, vaga 12"}]}`

```js
await page.getByRole('textbox', { name: 'Título' }).fill('Lâmpada queimada');
await page.getByRole('textbox', { name: 'Local' }).fill('Garagem, vaga 12');
```

```yaml
- textbox "Título" [invalid] [required] [ref=e11]: Lâmpada queimada
- textbox "Local" [invalid] [required] [ref=e14]: Garagem, vaga 12
- textbox "Descrição (opcional)" [ref=e17]
```

## 4. Registrar

`browser_click` `{"target":"@button Registrar pedido"}`

```js
await page.getByRole('button', { name: 'Registrar pedido' }).click();
```

```yaml
- heading "Quadro de pedidos" [level=1] [ref=e4]
- heading "Registrar pedido" [level=2] [ref=e8]
- textbox "Título" [required] [ref=e11]
- textbox "Local" [required] [ref=e14]
- textbox "Descrição (opcional)" [ref=e17]
- heading "Pedidos" [level=2] [ref=e21]
- status [ref=e30]: Pedido 1 registrado.
- listitem [ref=e32]:
- heading "Lâmpada queimada" [level=3] [ref=e35]
- 'button "Concluir pedido 1: Lâmpada queimada" [ref=e37]': Concluir
```

## 5. Concluir o pedido

`browser_click` `{"target":"@button Concluir pedido 1"}`

```js
await page.getByRole('button', { name: 'Concluir pedido 1: Lâmpada' }).click();
```

```yaml
- radio "Concluídos" [ref=e27]
- text: Concluídos
- status [ref=e30]: Nenhum pedido nesta lista.
```

## 6. Filtrar os concluídos

`browser_click` `{"target":"@radio Concluídos"}`

```js
await page.getByRole('radio', { name: 'Concluídos' }).click();
```

```yaml
- heading "Quadro de pedidos" [level=1] [ref=e4]
- heading "Registrar pedido" [level=2] [ref=e8]
- heading "Pedidos" [level=2] [ref=e21]
- radio "Abertos" [ref=e25]
- radio "Concluídos" [checked] [ref=e27]
- radio "Todos" [ref=e29]
- listitem [ref=e38]:
- heading "Lâmpada queimada" [level=3] [ref=e41]
- paragraph [ref=e42]: Garagem, vaga 12. Concluído em 22/12/2026
```

## 7. Abrir com um rascunho no endereço

`browser_navigate` `{"url":"http://127.0.0.1:4233/?volta#rascunho=1&titulo=Vazamento&local=Casa+de+bombas&descricao=Prazo+28%2F12"}`

```js
await page.goto('http://127.0.0.1:4233/?volta#rascunho=1&titulo=Vazamento&local=Casa+de+bombas&descricao=Prazo+28%2F12');
```

```yaml
- paragraph [ref=f1e9]: Este rascunho foi preenchido por um agente. Confira os campos antes de registrar.
- textbox "Título" [required] [ref=f1e12]: Vazamento
- textbox "Local" [required] [ref=f1e15]: Casa de bombas
- textbox "Descrição (opcional)" [ref=f1e18]: Prazo 28/12
- status [ref=f1e31]: Nenhum pedido nesta lista.
```
