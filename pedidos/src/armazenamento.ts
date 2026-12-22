import { mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { Caderno } from './pedido.ts';

export interface Armazenamento {
  ler(): Caderno;
  gravar(caderno: Caderno): void;
}

const VAZIO: Caderno = { proximo: 1, pedidos: [] };

export function armazenarEmMemoria(inicial = VAZIO): Armazenamento {
  let atual = inicial;
  return { ler: () => atual, gravar: (caderno) => { atual = caderno; } };
}

export class ArquivoEstragado extends Error {
  constructor(arquivo: string, causa: unknown) {
    super(`O arquivo ${arquivo} não pôde ser lido como lista de pedidos. Nada foi gravado. Corrija o arquivo ou mova-o para outro lugar e tente de novo.`, { cause: causa });
  }
}

/** Escreve ao lado e renomeia: se o processo cair no meio, o arquivo anterior continua inteiro. */
export function armazenarEmArquivo(arquivo: string): Armazenamento {
  return {
    ler() {
      let texto: string;
      try {
        texto = readFileSync(arquivo, 'utf8');
      } catch (erro) {
        if ((erro as NodeJS.ErrnoException).code === 'ENOENT') return VAZIO;
        throw new ArquivoEstragado(arquivo, erro);
      }
      try {
        return Caderno.parse(JSON.parse(texto));
      } catch (erro) {
        throw new ArquivoEstragado(arquivo, erro);
      }
    },
    gravar(caderno) {
      mkdirSync(dirname(arquivo), { recursive: true });
      const provisorio = `${arquivo}.${process.pid}.tmp`;
      try {
        writeFileSync(provisorio, `${JSON.stringify(caderno, null, 2)}\n`, { flush: true });
        renameSync(provisorio, arquivo);
      } finally {
        rmSync(provisorio, { force: true });
      }
    },
  };
}
