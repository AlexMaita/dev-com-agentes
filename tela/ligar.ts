import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import type { Server } from 'node:http';
import { fileURLToPath } from 'node:url';
import { criarApi } from '../pedidos/src/api.ts';
import { armazenarEmMemoria } from '../pedidos/src/armazenamento.ts';
import { criarServico } from '../pedidos/src/servico.ts';
import { controlarEntrada } from './entrada.ts';
import { criarTela } from './servidor.ts';

const PORTA = Number(process.env.PORTA_DA_TELA) || 4231;
const raiz = fileURLToPath(new URL('..', import.meta.url));

if (!existsSync(`${raiz}/apresentacao/dist/index.html`)) {
  console.log('Primeira vez: montando a página de apresentação.');
  const { status } = spawnSync('npm run build -w apresentacao', { cwd: raiz, shell: true, stdio: 'inherit' });
  if (status !== 0) process.exit(status ?? 1);
}

const servico = criarServico(armazenarEmMemoria());
if (process.env.SEM_EXEMPLOS !== '1') {
  const exemplos: { concluir?: boolean }[] = JSON.parse(readFileSync(new URL('../pedidos/exemplos.json', import.meta.url), 'utf8'));
  for (const { concluir, ...pedido } of exemplos) {
    const { numero } = servico.registrar(pedido);
    if (concluir) servico.concluir(numero);
  }
}

const entrada = controlarEntrada();
await escutar(criarApi(servico, { quemPodeEmoldurar: [`http://127.0.0.1:${PORTA}`, `http://localhost:${PORTA}`] }), 4233);
await escutar(criarTela(entrada), PORTA);
console.log(`Caderno de obra: http://127.0.0.1:${PORTA}\nQuadro de pedidos: http://127.0.0.1:4233\nPara desligar, use Ctrl+C.`);

if (process.env.SEM_ENTRADA !== '1') await entrada.ligar();
const { situacao, recado } = entrada.estado();
console.log(situacao === 'ligada' ? 'Entrada: http://127.0.0.1:4232' : `Entrada desligada. ${recado} O botão para ligar fica na folha 4.`);

for (const sinal of ['SIGINT', 'SIGTERM'] as const) process.on(sinal, () => { entrada.desligar(); process.exit(0); });
process.on('exit', () => entrada.desligar());

function escutar(servidor: Server, porta: number) {
  return new Promise<void>((pronto) => {
    servidor.on('error', (erro: NodeJS.ErrnoException) => {
      console.error(erro.code === 'EADDRINUSE' ? `A porta ${porta} já está em uso. Feche o que está nela e tente de novo.` : erro.message);
      process.exit(1);
    });
    servidor.listen(porta, '127.0.0.1', pronto);
  });
}
