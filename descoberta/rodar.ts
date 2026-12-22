import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { gravador, lerGravacoes, modeloGravado, modeloLigado } from '../comum/modelo.ts';
import { desenharFluxo, rodarCadeia } from './cadeia.ts';
import type { Cadeia } from './cadeia.ts';

const arquivo = (nome: string) => fileURLToPath(new URL(nome, import.meta.url));
const GRAVACOES = arquivo('gravacoes.json');

const ligado = modeloLigado();
const cadeia = await rodarCadeia(ligado ? gravador(ligado, GRAVACOES) : modeloGravado(GRAVACOES));
const { modelo, gravadoEm } = lerGravacoes(GRAVACOES);

const { retornos, ...etapas } = cadeia;
writeFileSync(arquivo('dados/retornos-limpos.json'), `${JSON.stringify(retornos, null, 2)}\n`);
writeFileSync(arquivo('saidas/cadeia.json'), `${JSON.stringify({ modelo, gravadoEm, ...etapas }, null, 2)}\n`);
writeFileSync(arquivo('saidas/resumo.md'), resumir(cadeia));

for (const { prompt, versao, aprovado, tentativas } of [cadeia.lacunas, cadeia.fluxo, cadeia.mensagens, cadeia.backlog]) {
  console.log(`${prompt} (v${versao}): ${aprovado ? 'aprovado' : 'precisa de uma pessoa'} na tentativa ${tentativas.length}`);
  for (const [i, { problemas }] of tentativas.entries()) for (const problema of problemas) console.log(`  tentativa ${i + 1}: ${problema}`);
}
console.log(`\nRespostas de ${modelo}, gravadas em ${gravadoEm}. Resultado em descoberta/saidas/resumo.md.`);

function resumir({ lacunas, fluxo, mensagens, falhas, backlog }: Cadeia) {
  const celula = (texto: string) => texto.replaceAll('|', '/').replaceAll('\n', ' ');
  const tabela = (titulos: string[], linhas: (string | number)[][]) =>
    [titulos, titulos.map(() => '---'), ...linhas].map((linha) => `| ${linha.map((c) => celula(String(c))).join(' | ')} |`).join('\n');
  const situacao = ({ aprovado, tentativas }: { aprovado: boolean; tentativas: { problemas: string[] }[] }) => {
    const ultimos = tentativas.at(-1)!.problemas;
    return aprovado ? `Aprovado na tentativa ${tentativas.length}.` : `**Não passou em ${tentativas.length} tentativas.** Ficou para uma pessoa:\n\n${ultimos.map((p) => `- ${p}`).join('\n')}`;
  };
  return `# Descoberta da visita técnica

Gerado por \`npm run descoberta\` com respostas de ${modelo}, gravadas em ${gravadoEm}. O texto é do modelo, sem retoque.

## O que falta no briefing

${situacao(lacunas)}

${tabela(['Pergunta', 'Quem responde', 'Impacto', 'Por quê'], lacunas.saida.lacunas.map((l) => [l.pergunta, l.quemResponde, l.impacto, l.porque]))}

${tabela(['Situação', 'Estado', 'O que a tela mostra'], lacunas.saida.casos.map((c) => [c.situacao, c.estado, c.tela]))}

## Fluxo

${situacao(fluxo)}

\`\`\`mermaid
${desenharFluxo(fluxo.saida)}
\`\`\`

## Mensagens

${situacao(mensagens)}

${tabela(['Falha', 'Título', 'Texto', 'Botão'], mensagens.saida.mensagens.map((m) => [falhas.find(({ codigo }) => codigo === m.codigo)?.texto ?? m.codigo, m.titulo, m.texto, m.botao]))}

## Backlog

${situacao(backlog)}

Pontos: impacto × moradores ÷ esforço. A conta é do código.

${tabela(['Pontos', 'Item', 'História', 'Retornos'], backlog.prioridade.map((i) => [i.pontos.toLocaleString('pt-BR'), i.titulo, i.historia, i.retornos.join(', ')]))}
`;
}
