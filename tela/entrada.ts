import { spawn } from 'node:child_process';
import type { ChildProcess } from 'node:child_process';
import { existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

export type Situacao = 'desligada' | 'montando' | 'ligando' | 'ligada' | 'falhou';

const PASTA = fileURLToPath(new URL('../entrar', import.meta.url));
const NEXT = createRequire(join(PASTA, 'package.json')).resolve('next/dist/bin/next');
const ENDERECO = 'http://127.0.0.1:4232/';
/** O build do Next chega perto disso. Com menos, o computador começa a usar o disco e trava. */
const MEMORIA_PARA_MONTAR = 1.3e9;

/** Monta e liga o aplicativo Next como processo separado, a pedido. */
export function controlarEntrada() {
  let situacao: Situacao = 'desligada';
  let recado = '';
  let processo: ChildProcess | undefined;

  const abrir = (argumentos: string[]) => {
    const filho = spawn(process.execPath, argumentos, { cwd: PASTA, env: { ...process.env, NEXT_TELEMETRY_DISABLED: '1' }, stdio: ['ignore', 'pipe', 'pipe'] });
    for (const saida of [filho.stdout, filho.stderr]) saida.on('data', (parte) => { recado = String(parte).trim().split('\n').at(-1)!.slice(0, 200); });
    return filho;
  };
  const rodar = (argumentos: string[]) => new Promise<void>((pronto, falhou) => {
    processo = abrir(argumentos).on('error', falhou).on('exit', (codigo) => (codigo === 0 ? pronto() : falhou(new Error(recado || 'O comando parou antes de terminar.'))));
  });

  async function ligar() {
    if (situacao !== 'desligada' && situacao !== 'falhou') return;
    recado = '';
    try {
      const montado = existsSync(join(PASTA, '.next/BUILD_ID'));
      if (!montado && process.availableMemory() < MEMORIA_PARA_MONTAR) {
        recado = `Há ${(process.availableMemory() / 1e9).toFixed(1).replace('.', ',')} GB livres, e montar pede 1,3 GB. Feche algum programa e tente de novo.`;
        return;
      }
      situacao = 'montando';
      await rodar(['preparar.ts']);
      if (!montado) await rodar([NEXT, 'build']);
      situacao = 'ligando';
      processo = abrir([NEXT, 'start', '--hostname', '127.0.0.1', '--port', '4232']).on('exit', () => { if (situacao === 'ligada') situacao = 'desligada'; });
      await responder(processo);
      situacao = 'ligada';
      recado = '';
    } catch (erro) {
      situacao = 'falhou';
      recado = (erro as Error).message;
    }
  }

  return { ligar, estado: () => ({ situacao, recado }), desligar: () => { situacao = 'desligada'; processo?.kill(); } };
}

async function responder(filho: ChildProcess) {
  for (let i = 0; i < 60; i++) {
    if (filho.exitCode !== null) throw new Error('A entrada parou ao ligar. Veja se a porta 4232 está livre.');
    if (await fetch(ENDERECO).then((r) => r.ok, () => false)) return;
    await new Promise((pronto) => setTimeout(pronto, 500));
  }
  throw new Error('A entrada não respondeu em 30 segundos.');
}
