# Revisão de segurança

Feita em 22/12/2026 por leitura do código e por tentativa. "Conferido" quer dizer que existe um teste ou um comando que mostra o resultado.

## Defeitos encontrados

| Gravidade | Defeito | Como apareceu | Correção | Conferido por |
|---|---|---|---|---|
| Alta | O limite de tentativas de senha caía com um cabeçalho. O Better Auth usa o `x-forwarded-for` que o navegador manda, e cada valor novo ganhava três tentativas novas | O corretor investigava um teste que falhava por causa do limite, em [`testes/correcoes/001`](../testes/correcoes/001-limite-de-tentativas.md) | `ipAddressHeaders: []` em `entrar/lib/auth.ts` | `entrada: trocar o cabeçalho de endereço não dá tentativa nova` |
| Alta | Uma página podia disfarçar o botão de enviar. A guarda procurava `[ref=e5]` na linha inteira, e um link com esse texto passava no lugar do botão | Teste escrito para tentar burlar a guarda | A referência só é lida entre os atributos do elemento, em `navegar/guarda.ts` | `testes/unidade/navegar.test.ts` |
| Baixa | O nome e o apartamento continuavam no texto quando vinham colados na torre: "apto 1201 torre A" | Teste da limpeza | Expressão corrigida em `descoberta/limpar.ts` | `testes/unidade/limpeza.test.ts` |

A primeira tentativa de corrigir o limite foi `disableIpTracking: true`. O nome sugere a coisa certa, mas a opção desliga o limite inteiro. O teste que já existia ficou vermelho e mostrou isso.

## O que foi olhado

| Tema | Situação |
|---|---|
| Entrada de dados | Zod no serviço, usado pela API e pelo terminal. Campo desconhecido é recusado. Corpo até 10 kB |
| Outra página chamando a API | O caderno e o quadro conferem `Host` e `Origin` e respondem 403. Na entrada, o Better Auth recusa o que está fora da lista de endereços |
| Texto virando HTML | As telas usam `textContent`, e o React escapa. Nenhum `innerHTML` ou `dangerouslySetInnerHTML` |
| Política de conteúdo | `default-src 'self'` em todas. A entrada usa um número novo por visita, sem `unsafe-inline` |
| Moldura | Só o caderno pode mostrar o quadro e a entrada dentro de uma moldura |
| Arquivos | A tela só lê o que está na lista de `tela/paginas.ts`. O caminho pedido nunca é juntado ao da pasta |
| Senha | Resumo criptográfico do Better Auth. Um teste procura a senha no banco e não acha |
| Sessão | Cookie `HttpOnly` e `SameSite=Lax`. Sair apaga a sessão no servidor |
| Mensagem de erro | Senha errada e e-mail sem cadastro dão a mesma resposta. O cadastro ainda conta que o e-mail já existe |
| Segredo | Criado no primeiro uso, em `.env.local`, fora do Git |
| O que vai ao modelo | Só o texto que passou por `exigirLimpo`. Sem isso, a cadeia para antes de chamar |
| Dependências | `npm audit` em 22/12/2026: nenhuma vulnerabilidade conhecida |

## Riscos aceitos

- **Sem HTTPS.** O cookie não tem `Secure`, porque tudo roda na própria máquina. Publicar pede HTTPS e outra configuração.
- **Um limite para todos.** Quem errar a senha de propósito três vezes a cada 10 segundos impede os outros de entrar. Num servidor de verdade, configure `trustedProxies` para separar por endereço.
- **O quadro não pede entrada.** Qualquer programa da máquina pode registrar, concluir e remover.
- **A limpeza não é garantia.** Ela conhece uma lista de nomes e alguns formatos. Um nome fora da lista passa.
