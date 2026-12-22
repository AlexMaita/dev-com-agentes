import { globSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export interface Requisito { id: string; nome: string; texto: string; testes: string[] }

const raiz = fileURLToPath(new URL('../', import.meta.url));
const ler = (padrao: string) => globSync(padrao, { cwd: raiz }).sort().map((arquivo) => readFileSync(raiz + arquivo, 'utf8'));

/** Liga cada requisito das especificações aos testes que citam o número dele no título. */
export function lerCobertura(): Requisito[] {
  const titulos = [...ler('testes/unidade/*.test.ts'), ...ler('testes/e2e/*.spec.ts')]
    .flatMap((texto) => [...texto.matchAll(/^\s*test\((['"`])(.+?)\1/gm)].map(([, , titulo]) => titulo!));
  return ler('especificacoes/*/especificacao.md')
    .flatMap((texto) => [...texto.matchAll(/^- \*\*([A-Z]\d+)\. (.+?)\.\*\* (.+)$/gm)])
    .map(([, id, nome, texto]) => ({ id: id!, nome: nome!, texto: texto!, testes: titulos.filter((titulo) => new RegExp(`\\b${id}\\b`).test(titulo)) }));
}
