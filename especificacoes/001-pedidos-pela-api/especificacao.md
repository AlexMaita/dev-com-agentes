# 001. Pedidos pela API

**Situação:** implementada. **Depende de:** nada.

## Para quê

O zelador do Edifício Jatobá, um condomínio fictício, recebe pedidos de manutenção por bilhete e por mensagem, e perde alguns. O Zelo guarda cada pedido num lugar só, mostra o que está aberto e registra quando terminou.

## Requisitos

- **P1. Registrar.** Quando chega um pedido com título e local, o sistema deve guardá-lo como aberto e devolver o número e a data.
- **P2. Recusar o incompleto.** Quando falta um campo ou o texto passa do limite, o sistema deve responder 400, dizer qual campo e o motivo, e não guardar nada.
- **P3. Listar.** Quando a lista é pedida, o sistema deve devolver os pedidos do mais novo para o mais antigo e, se houver filtro, só os daquela situação.
- **P4. Recusar situação desconhecida.** Quando o filtro não existe, o sistema deve responder 400 e dizer quais são os valores aceitos.
- **P5. Concluir.** Quando um pedido aberto é concluído, o sistema deve mudar a situação e guardar a data da conclusão.
- **P6. Concluir de novo não muda nada.** Quando o pedido já está concluído, o sistema deve responder 200 com o mesmo conteúdo, mantendo a primeira data.
- **P7. Remover.** Quando um pedido é removido, o sistema deve tirá-lo da lista e nunca reaproveitar o número dele.
- **P8. Número que não existe.** Quando a ação cita um número inexistente, o sistema deve responder 404 e sugerir conferir a lista.
- **P9. Corpo que não serve.** Quando o corpo não é JSON, o sistema deve responder 400. Quando passa de 10 kB, deve responder 413.
- **P10. Só a própria máquina.** Quando o pedido vem de outro endereço ou de outra página, o sistema deve responder 403.
- **P11. Página.** Quando a pessoa usa a página, o sistema deve permitir registrar, filtrar e concluir sem recarregar, e mostrar o erro ao lado do campo.
- **P12. Rascunho.** Quando a página abre com um rascunho no endereço, o sistema deve preencher os campos e esperar a pessoa enviar.

## Limites dos campos

| Campo | Regra |
|---|---|
| título | 3 a 80 caracteres |
| local | 2 a 60 caracteres |
| descrição | opcional, até 500 caracteres |

Espaços no começo e no fim não contam. Campo desconhecido é recusado.

## Esclarecimentos

| Pergunta | Resposta |
|---|---|
| Dá para reabrir um pedido concluído? | Não nesta entrega. Registra-se outro. |
| Remover apaga mesmo? | Sim. Por isso a página não tem o botão de remover, só a API e o terminal. |
| O número pode voltar depois de uma remoção? | Não. O zelador anota o número no papel, e o mesmo número para dois pedidos confundiria. |
| Quem registrou? | Fora desta entrega. Guardar nome pede a entrada pronta e a regra 5 da constituição. |

## Fora do escopo

Foto, prazo, prestador, aviso por e-mail, paginação e mais de um condomínio.
