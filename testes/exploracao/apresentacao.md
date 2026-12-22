# Exploração: apresentação

Transcrição resumida de 2026-12-22, gerada por `npm run explorar -- testes/exploracao/apresentacao.json`. O código é o que a ferramenta devolveu.

## 1. Abrir a página

`browser_navigate` `{"url":"http://127.0.0.1:4231/apresentacao/"}`

```js
await page.goto('http://127.0.0.1:4231/apresentacao/');
```

```yaml
- paragraph [ref=e5]: Edifício Jatobá, quadro de avisos
- region "Aviso principal" [ref=e7]:
- heading "Quebrou alguma coisa no prédio? Avise aqui." [level=1] [ref=e9]
- paragraph [ref=e10]: Bilhete na portaria se perde. No Zelo, cada pedido tem um número e fica na fila até o zelador concluir.
- paragraph [ref=e11]:
- link "Abrir o quadro de pedidos" [ref=e12]:
- link "Entrar no Zelo" [ref=e13]:
- region "Como funciona" [ref=e22]:
- heading "Como funciona" [level=2] [ref=e24]
- paragraph [ref=e28]:
- paragraph [ref=e32]:
- paragraph [ref=e36]:
- region "O que o Zelo não faz" [ref=e38]:
- heading "O que o Zelo não faz" [level=2] [ref=e40]
- region "Se for perigoso" [ref=e46]:
- heading "É perigoso? Não espere o zelador" [level=2] [ref=e48]
- radio "Cheiro de gás" [checked] [ref=e53]
- radio "Faísca, choque ou água na tomada" [ref=e55]
- radio "Alguém preso no elevador" [ref=e57]
- radio "Algo caindo do alto" [ref=e59]
- status [ref=e60]:
- paragraph [ref=e61]: Não acenda luz nem fogo. Abra as janelas, saia e ligue de fora.
- paragraph [ref=e62]:
- paragraph [ref=e64]: Prédio e pessoas são fictícios. Projeto de estudo.
```

## 2. Escolher outro perigo

`browser_click` `{"target":"@radio Algo caindo do alto"}`

```js
await page.getByRole('radio', { name: 'Algo caindo do alto' }).click();
```

```yaml
- radio "Cheiro de gás" [ref=e53]
- radio "Faísca, choque ou água na tomada" [ref=e55]
- radio "Alguém preso no elevador" [ref=e57]
- radio "Algo caindo do alto" [checked] [ref=e59]
- status [ref=e60]:
- paragraph [ref=e61]: Impeça a passagem embaixo e avise a portaria.
- strong [ref=e63]: "199"
```

## 3. Seguir para o quadro

`browser_click` `{"target":"@link Abrir o quadro de pedidos"}`

```js
await page.getByRole('link', { name: 'Abrir o quadro de pedidos' }).click();
```

```yaml
- heading "Quadro de pedidos" [level=1] [ref=f1e4]
- heading "Registrar pedido" [level=2] [ref=f1e8]
- heading "Pedidos" [level=2] [ref=f1e21]
```
