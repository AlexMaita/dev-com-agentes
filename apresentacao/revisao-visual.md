# Revisão visual

Uma rodada, em 22/12/2026: montar, fotografar em 375, 768 e 1280 pixels, olhar, corrigir e fotografar de novo. As imagens e as medidas estão em [`capturas/`](capturas/).

A medição automática (`npm run conferir-visual`) passou antes e depois: sem rolagem lateral, contraste acima de 4,5, título e ligação na primeira tela. Os cinco problemas abaixo só apareceram olhando as imagens.

| O que a imagem mostrou | Onde | O que mudou |
|---|---|---|
| Um vazio de 300 pixels embaixo do cartaz e duas colunas espremidas ao lado | 768 | O cartaz ocupa a largura toda, e as duas folhas ficam lado a lado embaixo |
| O aviso de perigo era a última coisa da página, depois de 1.400 pixels de rolagem | 375 | Vem logo depois do cartaz. No computador, continua na faixa de baixo |
| As opções não marcadas pareciam marcadas: círculo cheio e escuro | escuro | O papel é claro nos dois temas, e agora os controles sobre ele também são |
| Sobrava uma borda branca embaixo das tiras de destacar | todos | As tiras vão até a borda do papel |
| "O que é perigoso vai para a frente." A fila do Zelo mostra o mais novo em cima, sem olhar o perigo | texto | "Só os abertos, com o mais novo em cima." |

O último é o mais grave: a página prometia o que o produto não faz.
