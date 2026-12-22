import { ligarMcp } from './mcp.ts';

/*
 * Uso: npm run consultar -- vercel/next.js "pergunta técnica", ou só o nome da biblioteca para achar o identificador.
 * O identificador do Context7 começa com barra. Aqui ela fica de fora, porque o Git Bash do Windows a transformaria em caminho de pasta.
 */
const [biblioteca, pergunta = 'documentation'] = process.argv.slice(2);
if (!biblioteca) throw new Error('Diga a biblioteca e a pergunta. Exemplo: npm run consultar -- "Better Auth" "session in server component"');

try {
  const context7 = await ligarMcp('context7');
  const { texto, erro } = biblioteca.includes('/')
    ? await context7.chamar('query-docs', { libraryId: `/${biblioteca}`, query: pergunta })
    : await context7.chamar('resolve-library-id', { libraryName: biblioteca, query: pergunta });
  await context7.fechar();
  if (erro || !texto.trim()) throw new Error(texto || 'resposta vazia');
  console.log(texto);
} catch (erro) {
  console.error(`Sem documentação: ${(erro as Error).message}\nPare aqui. O código que depende dela não deve ser escrito de memória.`);
  process.exitCode = 1;
}
