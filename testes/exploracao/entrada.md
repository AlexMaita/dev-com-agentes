# Exploração: entrada

Transcrição resumida de 2026-12-22, gerada por `npm run explorar -- testes/exploracao/entrada.json`. O código é o que a ferramenta devolveu.

## 1. Abrir a página protegida sem entrar

`browser_navigate` `{"url":"http://127.0.0.1:4232/painel"}`

```js
await page.goto('http://127.0.0.1:4232/painel');
```

```yaml
- heading "Entrar" [level=1] [ref=e7]
- textbox "E-mail" [required] [ref=e10]
- textbox "Senha" [required] [ref=e12]
- button "Entrar" [ref=e14]
- link "Fazer cadastro" [ref=e16]:
```

## 2. Entrar com uma conta que não existe

`browser_fill_form` `{"fields":[{"name":"E-mail","type":"textbox","target":"@textbox E-mail","value":"exploracao@example.com"},{"name":"Senha","type":"textbox","target":"@textbox Senha","value":"cadeado-verde-42"}]}`

```js
await page.getByRole('textbox', { name: 'E-mail' }).fill('exploracao@example.com');
await page.getByRole('textbox', { name: 'Senha' }).fill('cadeado-verde-42');
```

```yaml
- textbox "E-mail" [required] [ref=e10]: exploracao@example.com
- textbox "Senha" [required] [ref=e12]: cadeado-verde-42
```

## 3. Enviar

`browser_click` `{"target":"@button Entrar"}`

```js
await page.getByRole('button', { name: 'Entrar' }).click();
```

```yaml
- textbox "E-mail" [required] [ref=e10]: exploracao@example.com
- textbox "Senha" [required] [ref=e12]
- alert [ref=e13]: E-mail e senha não combinam. Confira os dois e tente de novo.
- button "Entrar" [ref=e14]
- alert [ref=e17]
```

## 4. Esperar a resposta

`browser_wait_for` `{"text":"não combinam"}`

```js
await page.getByText("não combinam").first().waitFor({ state: 'visible' });
```

```yaml
- textbox "E-mail" [required] [ref=e10]: exploracao@example.com
- textbox "Senha" [required] [ref=e12]
- alert [ref=e13]: E-mail e senha não combinam. Confira os dois e tente de novo.
- button "Entrar" [ref=e14]
- alert [ref=e17]
```

## 5. Ir para o cadastro

`browser_click` `{"target":"@link Fazer cadastro"}`

```js
await page.getByRole('link', { name: 'Fazer cadastro' }).click();
```

```yaml
- heading "Fazer cadastro" [level=1] [ref=e18]
- textbox "Nome" [required] [ref=e21]
- textbox "E-mail" [required] [ref=e23]
- textbox "Senha" [required] [ref=e25]
- paragraph [ref=e26]: Pelo menos 10 caracteres.
- button "Fazer cadastro" [ref=e28]
```

## 6. Preencher com senha curta

`browser_fill_form` `{"fields":[{"name":"Nome","type":"textbox","target":"@textbox Nome","value":"Pessoa de Teste"},{"name":"E-mail","type":"textbox","target":"@textbox E-mail","value":"exploracao@example.com"},{"name":"Senha","type":"textbox","target":"@textbox Senha","value":"curta"}]}`

```js
await page.getByRole('textbox', { name: 'Nome' }).fill('Pessoa de Teste');
await page.getByRole('textbox', { name: 'E-mail' }).fill('exploracao@example.com');
await page.getByRole('textbox', { name: 'Senha' }).fill('curta');
```

```yaml
- textbox "Nome" [required] [ref=e21]: Pessoa de Teste
- textbox "E-mail" [required] [ref=e23]: exploracao@example.com
- textbox "Senha" [required] [ref=e25]: curta
```

## 7. Enviar com senha curta

`browser_click` `{"target":"@button Fazer cadastro"}`

```js
await page.getByRole('button', { name: 'Fazer cadastro' }).click();
```

```yaml
- heading "Fazer cadastro" [level=1] [ref=e18]
- textbox "Nome" [required] [ref=e21]: Pessoa de Teste
- textbox "E-mail" [required] [ref=e23]: exploracao@example.com
- textbox "Senha" [required] [ref=e25]: curta
- alert [ref=e27]
- alert [ref=e17]: Fazer cadastro | Zelo
```

## 8. Trocar por uma senha aceita

`browser_type` `{"target":"@textbox Senha","text":"cadeado-verde-42"}`

```js
await page.getByRole('textbox', { name: 'Senha' }).fill('cadeado-verde-42');
```

```yaml
- textbox "Nome" [required] [ref=e21]: Pessoa de Teste
- textbox "E-mail" [required] [ref=e23]: exploracao@example.com
- textbox "Senha" [required] [ref=e25]: cadeado-verde-42
```

## 9. Fazer o cadastro

`browser_click` `{"target":"@button Fazer cadastro"}`

```js
await page.getByRole('button', { name: 'Fazer cadastro' }).click();
```

```yaml
- heading "Pessoa de Teste" [level=1] [ref=e31]
- alert
- alert [ref=e17]: Crachá | Zelo
```

## 10. Esperar o crachá

`browser_wait_for` `{"text":"Válido até"}`

```js
await page.getByText("Válido até").first().waitFor({ state: 'visible' });
```

```yaml
- heading "Pessoa de Teste" [level=1] [ref=e31]
- term [ref=e34]: E-mail
- definition [ref=e35]: exploracao@example.com
- term [ref=e37]: Válido até
- definition [ref=e38]: 29/12/2026
- link "Abrir o quadro de pedidos" [ref=e40]:
- button "Sair" [ref=e41]
```

## 11. Sair

`browser_click` `{"target":"@button Sair"}`

```js
await page.getByRole('button', { name: 'Sair' }).click();
```

## 12. Esperar a página de fora

`browser_wait_for` `{"text":"Você está fora"}`

```js
await page.getByText("Você está fora").first().waitFor({ state: 'visible' });
```

```yaml
- heading "Você está fora" [level=1] [ref=e42]
- link "Entrar" [ref=e45]:
- link "Fazer cadastro" [ref=e46]:
```

## 13. Voltar à página protegida

`browser_navigate` `{"url":"http://127.0.0.1:4232/painel"}`

```js
await page.goto('http://127.0.0.1:4232/painel');
```

```yaml
- heading "Entrar" [level=1] [ref=f1e7]
```

## 14. Ver se o console reclamou de algo

`browser_console_messages` `{"level":"warning","all":true}`

Total messages: 1 (Errors: 1, Warnings: 0)

[ERROR] Failed to load resource: the server responded with a status of 401 (UNAUTHORIZED) @ http://127.0.0.1:4232/api/auth/sign-in/email:1
