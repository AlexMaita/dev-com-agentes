import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename } from 'node:path';
import { ligarMcp } from '../comum/mcp.ts';
import { lerRetrato } from '../navegar/agente.ts';

/*
 * Executa um arquivo de passos no navegador, pelo MCP do Playwright, e guarda a transcrição resumida ao lado.
 * Nos passos, "@button Registrar pedido" é o elemento com esse papel e nome no último retrato da página.
 * Uso, com o caderno ligado: npm run explorar -- testes/exploracao/quadro.json
 */
const [arquivo] = process.argv.slice(2);
if (!arquivo) throw new Error('Diga o arquivo de passos. Exemplo: npm run explorar -- testes/exploracao/quadro.json');

interface Passo { porque: string; ferramenta: string; argumentos?: Record<string, unknown>; ver?: string }
const { titulo, passos }: { titulo: string; passos: Passo[] } = JSON.parse(readFileSync(arquivo, 'utf8'));

let retrato = '';

/** Troca cada "@papel nome" pela referência do retrato, que é o que a ferramenta espera. */
function resolver<T>(valor: T): T {
  if (typeof valor === 'string' && valor.startsWith('@')) {
    const [, papel, nome] = valor.match(/^@(\w+) (.+)$/) ?? [];
    const linha = retrato.split('\n').find((l) => l.includes(`${papel} "${nome}`));
    const ref = linha?.match(/ \[ref=(\w+)\]/)?.[1];
    if (!ref) throw new Error(`Não há ${valor.slice(1)} na página aberta. O passo não pode virar teste.`);
    return ref as T;
  }
  if (Array.isArray(valor)) return valor.map(resolver) as T;
  if (valor && typeof valor === 'object') return Object.fromEntries(Object.entries(valor).map(([chave, v]) => [chave, resolver(v)])) as T;
  return valor;
}

const navegador = await ligarMcp('playwright');
const linhas = [`# Exploração: ${titulo}`, '', `Transcrição resumida de ${new Date().toISOString().slice(0, 10)}, gerada por \`npm run explorar -- ${arquivo.replaceAll('\\', '/')}\`. O código é o que a ferramenta devolveu.`];
try {
  for (const [i, { porque, ferramenta, argumentos, ver }] of passos.entries()) {
    const { texto, erro } = await navegador.chamar(ferramenta, resolver(argumentos));
    const codigo = texto.match(/```js\n([\s\S]*?)\n```/)?.[1];
    // O retrato inteiro é longo. Fica só o que o passo quis ver.
    retrato = lerRetrato((await navegador.chamar('browser_snapshot')).texto);
    const visto = ver ? retrato.split('\n').filter((linha) => new RegExp(ver, 'i').test(linha)).map((linha) => linha.trim()) : [];
    linhas.push('', `## ${i + 1}. ${porque}`, '', `\`${ferramenta}\` ${argumentos ? `\`${JSON.stringify(argumentos)}\`` : ''}`.trim());
    if (codigo) linhas.push('', '```js', codigo, '```');
    if (ferramenta === 'browser_console_messages') linhas.push('', texto.replace(/^###.*\n/, '').trim());
    if (erro) linhas.push('', `Não funcionou: ${texto.split('\n').find((l) => l.trim() && !l.startsWith('#')) ?? 'sem motivo'}`);
    if (ver) linhas.push('', visto.length ? '```yaml\n' + visto.join('\n') + '\n```' : `Nada com "${ver}" na página.`);
    console.log(`${i + 1}. ${erro ? 'ERRO ' : ''}${porque}\n${visto.map((l) => `   ${l}`).join('\n')}`);
  }
} finally {
  await navegador.fechar();
}
mkdirSync('testes/exploracao', { recursive: true });
writeFileSync(`testes/exploracao/${basename(arquivo, '.json')}.md`, `${linhas.join('\n')}\n`);
