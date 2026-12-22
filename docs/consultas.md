# Consultas à documentação

Feitas em 22/12/2026 pelo Context7 (`@upstash/context7-mcp` 4.9.19, sem chave), antes de escrever `entrar/`, `apresentacao/` e a configuração do Playwright. Ao serviço foi só o nome da biblioteca e a pergunta.

**Regra:** sem documentação disponível, o agente para. `npm run consultar` sai com código 1 e diz isso quando o serviço não responde.

```
npm run consultar -- "Better Auth" "node sqlite"                     # acha o identificador
npm run consultar -- better-auth/better-auth "node:sqlite adapter"   # lê o trecho
```

## O que mudou no código

| Pergunta | O que a documentação diz hoje | O que mudou aqui |
|---|---|---|
| Better Auth 1.7: SQLite sem dependência nativa | Aceita `new DatabaseSync(...)`, do `node:sqlite`, direto em `database` | `better-sqlite3`, a escolha mais comum, ficou de fora: precisa de binário por sistema |
| Better Auth: criar tabelas sem a linha de comando | `getMigrations(auth.options)` e `runMigrations()`, de `better-auth/db/migration` | `preparar.ts` cria as tabelas na primeira vez, e o teste usa o mesmo caminho em memória |
| Better Auth: limite de tentativas em ação no servidor | Chamadas por `auth.api` não passam pelo limite; só as que chegam por HTTP | O formulário chama a API pelo navegador. O plano inicial era uma ação no servidor, que deixaria a senha ser tentada sem limite |
| Better Auth: onde o limite fica guardado | Em memória, por padrão; aceita `storage: 'database'` | Fica no banco. Reiniciar o servidor não zera as tentativas |
| Better Auth: endereço do serviço | `baseURL` aceita `allowedHosts`, e o que não está na lista é recusado | Lista com `127.0.0.1:4232` e `localhost:4232`. `protocol: 'http'` evita o cookie que só funciona com HTTPS |
| Next 16: onde pôr cabeçalho em toda página | O arquivo se chama `proxy.ts`, com a função `proxy`. Antes era `middleware.ts` | `entrar/proxy.ts` |
| Next 16: política de conteúdo | Um número novo por visita, posto no pedido e na resposta. O Next aplica nos próprios scripts | Copiado sem `upgrade-insecure-requests`, que não serve para endereço local sem HTTPS |
| Next 16: TypeScript 7 | `next build` chama o `tsc` do projeto, e isso é o que permite a versão 7 | Uma versão só do TypeScript no repositório |
| Tailwind 4 com Vite | Plugin `@tailwindcss/vite`, e o tema fica no CSS com `@theme` | Não há `tailwind.config.js` nem PostCSS na apresentação |
| Playwright: mais de um servidor | `webServer` aceita lista | Não foi preciso: `tela/ligar.ts` já liga os três |

## Trechos que decidiram

> "Server-side requests made using `auth.api` aren't affected by rate limiting."
>
> Better Auth, `docs/concepts/rate-limit.mdx`

## O que a consulta não pegou

- De quem é cada tentativa de senha. O Better Auth lê o endereço no `x-forwarded-for`, e o navegador pode mandar o que quiser ali. A busca falava do limite, não disso. Apareceu lendo o código da biblioteca, no [caso do corretor](../testes/correcoes/001-limite-de-tentativas.md).
- Que `disableIpTracking` desliga também o limite. O nome não diz, e só o teste mostrou.
- O `node:sqlite` ainda mostra um aviso de experimental no Node 24.14.
