import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

/*
 * Mede os critérios do PRD e guarda as capturas. Uso, com o caderno ligado: npm run conferir-visual -- depois
 * Os números não substituem olhar as imagens: eles não veem texto apertado nem coisa torta.
 */
const [rodada = 'depois'] = process.argv.slice(2);
const TAMANHOS = [['celular', 375, 667], ['tablet', 768, 1024], ['computador', 1280, 800]] as const;
const saida = (nome: string) => fileURLToPath(new URL(`capturas/${rodada}-${nome}`, import.meta.url));

const navegador = await chromium.launch({ channel: process.env.CI ? undefined : 'chrome' });
const medidas = [];
for (const tema of ['light', 'dark'] as const) {
  for (const [nome, width, height] of TAMANHOS) {
    const pagina = await navegador.newPage({ viewport: { width, height }, colorScheme: tema });
    const externos: string[] = [];
    const erros: string[] = [];
    pagina.on('request', (pedido) => { if (!pedido.url().startsWith('http://127.0.0.1:4231/')) externos.push(pedido.url()); });
    pagina.on('console', (mensagem) => { if (mensagem.type() === 'error') erros.push(mensagem.text()); });
    await pagina.goto('http://127.0.0.1:4231/apresentacao/');
    medidas.push({ tema: tema === 'light' ? 'claro' : 'escuro', tamanho: `${nome}, ${width} px`, ...(await pagina.evaluate(medir)), pedidosExternos: externos.length, errosNoConsole: erros.length });
    if (tema === 'light' || nome === 'computador') {
      await pagina.screenshot({ path: saida(`${nome}${tema === 'dark' ? '-escuro' : ''}.jpg`), type: 'jpeg', quality: 60, fullPage: true });
    }
    await pagina.close();
  }
}
await navegador.close();
writeFileSync(saida('medidas.json'), `${JSON.stringify(medidas, null, 2)}\n`);
console.table(medidas.map(({ contrasteBaixo, ...resto }) => ({ ...resto, contrasteBaixo: contrasteBaixo.length })));
for (const { tema, tamanho, contrasteBaixo } of medidas) for (const caso of contrasteBaixo) console.log(`${tema}, ${tamanho}: ${caso}`);

/** Roda dentro da página, por isso não usa nada de fora. */
function medir() {
  const tela = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!;
  const lerCor = (cor: string) => { tela.clearRect(0, 0, 1, 1); tela.fillStyle = cor; tela.fillRect(0, 0, 1, 1); return [...tela.getImageData(0, 0, 1, 1).data]; };
  const luz = (cor: number[]) => cor.slice(0, 3).map((c) => (c / 255 <= 0.04045 ? c / 255 / 12.92 : ((c / 255 + 0.055) / 1.055) ** 2.4)).reduce((soma, c, i) => soma + c * [0.2126, 0.7152, 0.0722][i]!, 0);
  const fundoDe = (elemento: Element | null): number[] => {
    for (let e = elemento; e; e = e.parentElement) { const cor = lerCor(getComputedStyle(e).backgroundColor); if (cor[3] === 255) return cor; }
    return [255, 255, 255, 255];
  };
  const contrasteBaixo = [...document.querySelectorAll('body *')]
    .filter((e) => !e.closest('[aria-hidden=true], script') && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim()))
    .map((e) => { const [a, b] = [luz(lerCor(getComputedStyle(e).color)), luz(fundoDe(e))].sort((x, y) => y - x) as [number, number]; return { texto: e.textContent!.trim().slice(0, 40), razao: Math.round(((a + 0.05) / (b + 0.05)) * 10) / 10 }; })
    .filter(({ razao }) => razao < 4.5)
    .map(({ texto, razao }) => `${razao} em "${texto}"`);
  const naPrimeiraTela = (seletor: string) => { const caixa = document.querySelector(seletor)!.getBoundingClientRect(); return caixa.bottom <= innerHeight; };
  return {
    rolagemLateral: document.documentElement.scrollWidth > innerWidth,
    tituloNaPrimeiraTela: naPrimeiraTela('h1'),
    ligacaoNaPrimeiraTela: naPrimeiraTela('main a'),
    alvosPequenos: [...document.querySelectorAll('a, button, label')].filter((e) => e.getBoundingClientRect().height < 24).length,
    contrasteBaixo,
  };
}
