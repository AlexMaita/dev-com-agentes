# Descoberta da visita técnica

Gerado por `npm run descoberta` com respostas de qwen3:4b-instruct, gravadas em 2026-12-22. O texto é do modelo, sem retoque.

## O que falta no briefing

Aprovado na tentativa 1.

| Pergunta | Quem responde | Impacto | Por quê |
| --- | --- | --- | --- |
| Como o morador vai saber se o horário foi realmente confirmado para o prestador? | morador | alto | Se não houver confirmação visual, o prestador pode achar que foi cancelado ou que não foi marcado, gerando desconfiança e perda de tempo no local do serviço. O produto precisa mostrar que a marcação foi feita e aceita pelo sistema, não apenas pelo grupo de mensagens. O que muda é a confiabilidade do sistema e a transparência do processo para o prestador e o morador. |
| Como o sistema vai saber se o morador está em casa no horário escolhido? | sindico | alto | Se o sistema não tem forma de saber se o morador está presente, o prestador pode chegar e não encontrar ninguém. O produto precisa ter um mecanismo de verificação de presença, como um aviso de confirmação com o morador em casa, ou um sistema de notificação que só é enviada se o morador estiver ativo. O que muda é a segurança do serviço e a previsibilidade do atendimento. |
| Como o sistema vai lidar com moradores que não têm celular ou não usam apps? | morador | alto | Se o sistema depende de celular e app, ele não atende a todos os moradores. O que muda é a acessibilidade do produto. Precisa haver uma forma de marcar o horário sem app, como um formulário físico ou um número de telefone para marcar. O que muda é a inclusão e a usabilidade do produto. |
| Como o sistema vai saber se o prestador já está no local ou se foi reagendado? | sindico | alto | Se o sistema não tem forma de verificar o status do prestador, ele pode enviar o horário errado. O que muda é a precisão do serviço. O produto precisa ter um campo de status do prestador (ex: 'no local', 'em trânsito', 'cancelado') para evitar conflitos. O que muda é a eficiência e a previsibilidade do atendimento. |
| Como o sistema vai lidar com horários que já estão ocupados? | sindico | alto | Se não houver verificação de ocupação, o morador pode escolher um horário que já foi marcado. O que muda é a segurança do horário. O produto precisa ter um sistema de bloqueio de horários, para evitar que dois moradores escolham o mesmo horário. O que muda é a prevenção de conflitos e a organização do serviço. |
| Como o sistema vai notificar os outros moradores se o morador não estiver em casa? | sindico | alto | Se o sistema não notificar os outros, o grupo de mensagens fica confuso. O que muda é a comunicação coletiva. O produto precisa ter um mecanismo de notificação automática para todos os moradores quando o horário é escolhido e o morador não está em casa. O que muda é a clareza e a prevenção de confusão no grupo. |
| Como o sistema vai lidar com o caso de o morador escolher um horário fora do horário comercial? | sindico | alto | Se o sistema não rejeita horários fora do horário comercial, o prestador pode chegar em horário errado. O que muda é a validação do horário. O produto precisa ter um limite de horário comercial definido e uma mensagem de erro se o horário estiver fora. O que muda é a eficiência e a segurança do serviço. |
| Como o sistema vai saber se o grupo de mensagens está bloqueado para notificações? | sindico | alto | Se o grupo está bloqueado, o sistema não pode enviar mensagens. O que muda é a resiliência do sistema. O produto precisa ter um mecanismo de verificação do grupo e uma opção de contato direto com o administrador. O que muda é a capacidade de lidar com falhas e manter a comunicação. |

| Situação | Estado | O que a tela mostra |
| --- | --- | --- |
| Morador escolhe horário e confirma com sucesso. Prestador chega e encontra o morador em casa. | sucesso | Mostra confirmação com horário e nome do prestador. Morador vê que o encanador está no horário escolhido. |
| Morador escolhe horário, mas não tem internet ou não consegue acessar a tela. | erro | Mostra erro com mensagem: 'Não foi possível confirmar o horário. Tente novamente.' |
| Morador escolhe horário, mas não tem celular ou não atende a notificação. | vazio | Mostra mensagem: 'Nenhum morador atendeu. Aviso enviado para todos os moradores.' |
| Morador escolhe horário, mas o prestador já está no local e não pode ser reagendado. | carregando | Mostra mensagem: 'Horário já ocupado. O prestador está no local. Aviso enviado para o grupo.' |
| Morador escolhe horário, mas o grupo de mensagens está bloqueado por regras de grupo. | sucesso | Mostra mensagem: 'Não foi possível enviar aviso. Grupo bloqueado. Contate o administrador.' |
| Morador escolhe horário, mas o horário está fora do horário comercial. | erro | Mostra mensagem: 'Horário fora do horário comercial. Escolha outro horário.' |

## Fluxo

Aprovado na tentativa 3.

```mermaid
flowchart TD
  p1(["Morador começa a marcar visita técnica"])
  p2{"Morador escolhe um horário para a visita técnica?"}
  p3{"Horário escolhido está fora do horário comercial?"}
  p4{"Horário escolhido já está ocupado?"}
  p5["Sistema confirma horário com o prestador"]
  p6["Sistema envia aviso para todos os moradores"]
  p7[/"Sistema não conseguiu enviar aviso por falta de conexão?"/]
  p8[/"Horário escolhido não é válido para o serviço"/]
  p9[/"Horário já está ocupado por outra visita técnica"/]
  p10(["Visita técnica marcada com sucesso"])
  p1 -->|"inicio"| p2
  p2 -->|"fora_horario_comercial"| p3
  p2 -->|"horario_ocupado"| p4
  p3 -->|"tentar_novo_horario"| p2
  p3 -->|"não_pode_usar"| p8
  p4 -->|"tentar_novo_horario"| p2
  p4 -->|"não_disponivel"| p9
  p4 -->|"horario_disponivel"| p5
  p5 -->|"confirmado"| p6
  p6 -->|"todos_avistos"| p10
  p6 -->|"sem_conexao"| p7
  p7 -->|"reenviar_mensagem"| p2
  p8 -->|"tentar_novo_horario"| p2
  p9 -->|"tentar_novo_horario"| p2
```

## Mensagens

Aprovado na tentativa 2.

| Falha | Título | Texto | Botão |
| --- | --- | --- | --- |
| Sistema não conseguiu enviar aviso por falta de conexão? | Conexão fraca | A conexão com o sistema está fraca | Tentar novamente |
| Horário escolhido não é válido para o serviço | Horário não aceito | Escolha um horário dentro do horário comercial | Escolher outro |
| Horário já está ocupado por outra visita técnica | Horário ocupado | Esse horário já está reservado para outro morador | Verificar horário |
| Morador escolhe horário, mas não tem internet ou não consegue acessar a tela. | Tela indisponível | A tela não está acessível no momento | Verificar conexão |
| Morador escolhe horário, mas o horário está fora do horário comercial. | Horário fora do horário comercial | O horário escolhido está fora do horário comercial | Escolher outro |

## Backlog

Aprovado na tentativa 3.

Pontos: impacto × moradores ÷ esforço. A conta é do código.

| Pontos | Item | História | Retornos |
| --- | --- | --- | --- |
| 3 | Validação de documento e confirmação prévia de visita | Como morador, quero que o técnico entre com a identificação válida e que a visita seja confirmada com antecedência, para garantir segurança e transparência. | r05, r11 |
| 2 | Comunicação prévia do horário de visita do técnico | Como morador, quero que o horário do técnico seja comunicado com antecedência, para não ficar surpreso com a chegada e perder o tempo de serviço. | r01, r03 |
| 1,5 | Lembrete véspera de serviço | Como morador, quero receber um lembrete na véspera do serviço, para não esquecer de marcar uma manutenção. | r07 |
| 1,5 | Opção de atendimento via porteiro para moradores com dificuldade de uso de aplicativo | Como morador, quero ter a opção de falar com o porteiro para marcar serviços, especialmente se sou idoso ou não consigo usar o aplicativo, para ter acesso fácil ao atendimento. | r04 |
| 1,3 | Horários flexíveis para plantão e fins de semana | Como morador, quero que os horários de atendimento sejam flexíveis para pessoas que trabalham em plantão ou nos fins de semana, para não perder o tempo em espera. | r08 |
| 1,3 | Marcação de serviço com base no CPF e unidade do morador | Como morador, quero que o serviço seja marcado com base no meu CPF e unidade, para evitar que outros moradores sejam afetados por uma marcação errada. | r02 |
| 1 | Relatório pós-conserto com detalhamento do serviço | Como morador, quero que o técnico informe o que foi feito após o conserto, para saber se o serviço foi bem executado e poder comprovar em caso de problema futuro. | r12 |
| 1 | Atribuição única de prestador por unidade e horário | Como morador, quero que os serviços sejam atribuídos de forma única a cada unidade, para evitar conflitos de horários entre vizinhos. | r10 |
