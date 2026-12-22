# dev-com-agentes

O Zelo, um sistema fictício de pedidos de manutenção de condomínio, construído do briefing à página de apresentação por um agente de código, com o registro do que foi pedido, conferido e do que falhou.

![Caderno de obra aberto na folha dos testes no navegador](docs/caderno.png)

Uma falha encontrada no caminho: trocar um cabeçalho zerava o limite de tentativas de senha. Abaixo, 12 tentativas com senha errada. O código 429 é o servidor pedindo para esperar.

```
ANTES
- sem cabeçalho                                  401 401 401 429 429 429
- x-forwarded-for com um valor novo a cada vez   401 401 401 401 401 401
DEPOIS
+ sem cabeçalho                                  401 401 429 429 429 429
+ x-forwarded-for com um valor novo a cada vez   429 429 429 429 429 429
```

O caso inteiro está em [`testes/correcoes/001`](testes/correcoes/001-limite-de-tentativas.md).

## O que tem dentro

| Pasta | O que é |
|---|---|
| `descoberta/` | Quatro prompts em cadeia, de um briefing incompleto a um backlog em ordem. O texto dos moradores é limpo por código antes do modelo |
| `especificacoes/` | Constituição e duas entregas, cada uma com especificação, plano e tarefas. Um teste cobra que todo requisito tenha teste |
| `pedidos/` | API, linha de comando e quadro de pedidos sobre um serviço só |
| `entrar/` | Cadastro, entrada e página protegida com Next 16 e Better Auth, feitos com [consulta à documentação](docs/consultas.md) |
| `testes/` | Exploração pelo MCP do Playwright, plano, testes e o caso do corretor |
| `navegar/` | Agente que lê uma vistoria, preenche o formulário e para antes de enviar. O bloqueio é por código |
| `apresentacao/` | Página feita a partir de um [PRD](apresentacao/PRD.md), com [revisão visual](apresentacao/revisao-visual.md) em três tamanhos |
| `.claude/` e `AGENTS.md` | Instruções, quatro agentes, quatro comandos, limites e uma skill de triagem |
| `tela/` | O caderno de obra: nove folhas, com o artefato de cada etapa e as aplicações funcionando |

## Como rodar

Precisa do Node 24. Não precisa de chave, Docker nem modelo instalado.

```bash
npm ci
npm run tela
```

Abra http://127.0.0.1:4231. Na primeira vez, o comando monta a apresentação e a entrada, o que levou 24 segundos neste computador. Se houver menos de 1,3 GB de memória livre, a entrada fica desligada, com um botão na folha 4.

| Porta | O que abre |
|---|---|
| 4231 | caderno de obra e página de apresentação |
| 4232 | entrada |
| 4233 | quadro de pedidos |

Outros comandos:

```bash
npm run zelo -- criar --titulo "Lâmpada queimada" --local "Garagem"   # linha de comando
npm run descoberta                      # repete a cadeia com as respostas gravadas
npm run navegar                         # repete a navegação no Chrome (feche a tela antes)
npm run consultar -- "Better Auth" "node sqlite"   # pergunta ao Context7 (usa a internet)
git config core.hooksPath .githooks     # liga a conferência antes do commit
```

Para usar um modelo de verdade, copie `.env.example` para `.env` e preencha `LLM_BASE_URL`. As respostas gravadas são do `qwen3:4b-instruct`, no Ollama, em 22/12/2026.

## Como funciona

```mermaid
flowchart TD
  B[Briefing e retornos] -->|limpos por código| D[Cadeia de prompts]
  D --> L[Backlog em ordem]
  L -.->|próxima entrega| E[Especificação, plano e tarefas]
  E --> C[Código]
  X[Context7] -->|sem documentação, para| C
  C --> P[Exploração no navegador]
  P --> T[Plano e testes]
  T -->|falhou| R[Corretor]
  R -->|defeito do teste| T
  R -->|defeito do produto| C
  T -->|passou| H[Gancho e workflow]
```

Na navegação, o modelo nunca fala direto com o navegador:

```mermaid
sequenceDiagram
  participant M as Modelo
  participant G as Guarda, em código
  participant N as Navegador
  participant P as Pessoa
  M->>G: preencher título, local e descrição
  G->>N: é campo da página do roteiro, passa
  M->>G: clicar em Registrar pedido
  G-->>M: é botão, bloqueado
  P->>N: confere o rascunho e envia
```

## Decisões técnicas

- **Guarda com lista do que pode, no lugar de lista do que não pode.** O agente lê, abre duas páginas e preenche campo. Botão nunca. Proibir pelo nome do botão falharia no primeiro nome diferente.
- **Resposta do modelo conferida por código.** Passar no esquema não basta: um item do backlog pode citar um retorno que não existe. As regras devolvem o problema ao modelo, com três tentativas no máximo. O texto do problema importa: o [fluxo](docs/saidas/fluxo-tres-rodadas.txt) só passou quando a conferência apontou a ligação que faltava, e não os quatro passos que ficaram fora do caminho. Pedir a outro modelo que avaliasse traria uma segunda fonte de erro.
- **`node:sqlite` no lugar de `better-sqlite3`.** A documentação atual do Better Auth aceita o SQLite do próprio Node. Assim, não há binário por sistema para baixar ou compilar. O preço é o aviso de experimental no terminal.
- **AGENTS.md como fonte única.** O Claude Code e o Copilot leem o mesmo arquivo. Dois arquivos com o mesmo conteúdo ficariam diferentes na segunda mudança.
- **Limite em três camadas.** A instrução explica, a permissão nega e o gancho confere. A instrução sozinha depende de o modelo obedecer.
- **O teste cita o requisito no título.** Uma tabela à parte ligando requisito e teste envelhece sem ninguém notar. O título é lido pela própria suíte.

## Testes

```bash
npm run tipos
npm test            # 72 testes, sem rede e sem modelo
npm run test:e2e    # 17 testes no Google Chrome, com as três portas livres
```

O workflow está pronto para rodar os três no GitHub e guardar o relatório do Playwright quando algo falha.

### Medições com o modelo local

Uma rodada, com `qwen3:4b-instruct` e temperatura 0, em 22/12/2026. Os números saem de `npm run medir-skill`.

| O que foi medido | Resultado |
|---|---|
| A descrição da skill dispara na hora certa, 12 frases | 11 de 12 |
| Script de triagem, frases usadas para ajustar | 16 de 16 |
| Script de triagem, frases guardadas para conferir | 10 de 10 |
| Script de triagem, frases no jeito de falar de morador | 2 de 10, com os 8 erros marcados como dúvida |
| Modelo com a referência da skill, nas mesmas 10 frases | 6 de 10 |

Dois dos quatro erros do modelo são graves: "goteira bem em cima da tomada" e "a grade da varanda soltou" saíram como urgentes, e eram emergência. Quem decide continua sendo uma pessoa.

## Limitações

- **Quem fez os papéis.** Uma sessão do Claude Code seguiu os arquivos dos agentes e falou com o MCP por um script. Os agentes não foram chamados um a um pelo mecanismo do Claude Code.
- **O backlog não virou código.** A descoberta trata de marcar visita técnica, a próxima funcionalidade. O que está construído são os pedidos e a entrada.
- **Copilot e entrada pelo GitHub** estão configurados e não foram testados.
- **A cadeia da descoberta** usou um modelo de 4 bilhões de parâmetros. A conferência garante a forma, não a qualidade: o fluxo aprovado ainda pergunta do horário duas vezes. Foram três rodadas, e a gravada é a última.
- **A limpeza de dados** conhece uma lista de nomes e alguns formatos. Um nome fora da lista passa.
- **Um limite de tentativas para todos.** Quem errar a senha de propósito atrapalha os outros. O motivo e a saída estão em [`docs/seguranca.md`](docs/seguranca.md).
- **Dois terminais ao mesmo tempo** podem perder um pedido: cada um lê o arquivo, muda e grava.
- **Tudo local.** Sem HTTPS e sem publicação. O quadro não pede entrada.
- **Sistemas.** Rodado inteiro no Windows 11. No Linux, em container, passaram os 72 testes sem navegador. No macOS, ainda não. O workflow também não rodou no GitHub.

## Origem

Projeto de estudo inspirado no material público da UniPDS (Engenharia de Software com IA Aplicada), com tema e código próprios. Feito com ajuda de IA (Claude).

## English summary

Zelo is a fictional building maintenance tracker, built from briefing to landing page by a coding agent. The repository keeps the evidence of each step: versioned prompts with schema checks, specifications tied to tests, documentation lookups, Playwright tests derived from MCP exploration, and a browser agent that fills a form but is blocked by code from submitting it. A local notebook screen shows what was asked, how it was checked and what failed. It runs offline with recorded answers from a small local model. All people and data are invented.

## Licença

[MIT](LICENSE)
