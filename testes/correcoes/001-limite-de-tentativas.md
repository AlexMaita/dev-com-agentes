# 001. A quarta tentativa de senha

**Teste:** "depois de três tentativas seguidas, a quarta pede para esperar". **Data:** 22/12/2026. **Saídas:** [antes](../../docs/saidas/corretor-antes.txt) e [depois](../../docs/saidas/corretor-depois.txt).

## Falha 1: a mensagem de espera chega cedo

**Sintoma.** Na segunda tentativa, a tela já dizia para esperar. Os outros 13 testes passavam.

**Causa.** O limite é um só para a porta inteira. O teste anterior tinha gastado duas das três tentativas, segundos antes. O limite era conhecido desde a consulta à documentação, e o gerador não levou em conta.

**De quem é.** Do teste: cada cenário deveria começar do zero.

**Mudança.** Antes de cada teste da entrada, a tabela de tentativas do banco de teste é zerada. Ficaram de fora esperar 10 segundos, que esconde o problema, e aceitar a mensagem em qualquer tentativa, que enfraquece a conferência.

**O que apareceu no caminho.** Para saber quem o limite conta, o corretor leu a biblioteca e tentou burlar: um `x-forwarded-for` novo a cada pedido ganhava tentativas sem fim. Isso é defeito do produto. Virou teste de unidade e correção em `entrar/lib/auth.ts`.

## Falha 2: a mensagem de espera nunca chega

**Sintoma.** Com a primeira mudança, falhou três vezes em três. A quarta tentativa mostrava "E-mail e senha não combinam".

**Causa.** A mensagem da tentativa anterior continuava na tela. A conferência passava na hora, e o teste preenchia o formulário de novo antes de ele ser limpo. Parte dos cliques não enviava nada, e a conta não chegava a quatro.

**De quem é.** Dos dois. O teste não esperava a resposta. E a tela repetia o mesmo aviso sem trocar o texto, o que um leitor de tela não lê de novo.

**Mudança.** O teste espera a resposta do servidor em cada tentativa. O formulário esconde o aviso enquanto espera.

## Resultado

Três rodadas seguidas com 14 de 14. Nenhum tempo de espera aumentado.
