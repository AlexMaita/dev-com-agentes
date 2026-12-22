import assert from 'node:assert/strict';
import { existsSync, globSync, readFileSync, statSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const raiz = fileURLToPath(new URL('../../', import.meta.url));
const ler = (arquivo: string) => readFileSync(join(raiz, arquivo), 'utf8').replaceAll('\r\n', '\n');
const achar = (padrao: string) => globSync(padrao, { cwd: raiz }).map((arquivo) => arquivo.replaceAll('\\', '/'));

/** Cabeçalho no formato "campo: valor", uma linha por campo, que é tudo o que estes arquivos usam. */
function cabecalho(arquivo: string) {
  const [, topo] = ler(arquivo).match(/^---\n([\s\S]+?)\n---\n/) ?? [];
  assert.ok(topo, `${arquivo} não começa com cabeçalho`);
  return Object.fromEntries(topo.split('\n').map((linha) => [linha.slice(0, linha.indexOf(':')), linha.slice(linha.indexOf(':') + 1).trim()]));
}

/** Caminhos do projeto citados entre crases ou em link. Padrões, moldes e arquivos que só existem depois de rodar ficam de fora. */
function caminhosCitados(arquivo: string) {
  const texto = ler(arquivo);
  const entreCrases = [...texto.matchAll(/`((?:\.?[\w-]+\/)+[\w.-]*)`/g)].map(([, caminho]) => join(raiz, caminho!));
  const emLinks = [...texto.matchAll(/\]\((?!https?:|#)([^)]+)\)/g)].map(([, caminho]) => join(raiz, dirname(arquivo), caminho!));
  return [...entreCrases, ...emLinks].filter((caminho) => !/NNN|\.dados/.test(caminho));
}

test('skill: cabeçalho aceito, descrição que diz o que faz e quando usar', () => {
  const [arquivo, ...outras] = achar('.claude/skills/*/SKILL.md');
  assert.ok(arquivo && !outras.length);
  const { name, description } = cabecalho(arquivo) as Record<'name' | 'description', string>;
  assert.equal(name, basename(dirname(arquivo)));
  assert.match(name, /^[a-z0-9-]{1,64}$/);
  assert.match(description, /Use quando /);
  assert.ok(description.length <= 1024);
  assert.ok(ler(arquivo).split('\n').length < 500);
});

test('agentes: nome igual ao do arquivo, descrição com "Use" e ferramentas declaradas', () => {
  const agentes = achar('.claude/agents/*.md');
  assert.equal(agentes.length, 4);
  for (const arquivo of agentes) {
    const { name, description, tools } = cabecalho(arquivo);
    assert.equal(name, basename(arquivo, '.md'));
    assert.match(description ?? '', /\bUse /);
    assert.ok(tools, `${arquivo} herdaria todas as ferramentas`);
  }
});

test('agentes: quem planeja e quem gera não têm terminal, e nenhum roda código solto no navegador', () => {
  const ferramentas = (nome: string) => (cabecalho(`.claude/agents/${nome}.md`).tools ?? '').split(', ');
  for (const nome of ['planejador-de-testes', 'gerador-de-testes']) assert.ok(!ferramentas(nome).some((f) => f === 'Bash' || f === 'Edit'), nome);
  for (const nome of ['planejador-de-testes', 'gerador-de-testes', 'corretor-de-testes']) {
    assert.ok(!ferramentas(nome).some((f) => /evaluate|run_code|\*/.test(f)), nome);
  }
});

test('comandos: só uma pessoa dispara, e cada um termina pedindo revisão', () => {
  const comandos = achar('.claude/commands/*.md');
  assert.deepEqual(comandos.map((c) => basename(c, '.md')).sort(), ['especificar', 'implementar', 'planejar', 'tarefas']);
  for (const arquivo of comandos) {
    assert.equal(cabecalho(arquivo)['disable-model-invocation'], 'true', arquivo);
    assert.match(ler(arquivo), /\$ARGUMENTS/);
    assert.match(ler(arquivo), /peça a revisão|decide .* é a pessoa/, arquivo);
  }
});

test('permissões: o que não tem volta está negado, e o que está negado não aparece como permitido', () => {
  const { allow, ask, deny }: Record<'allow' | 'ask' | 'deny', string[]> = JSON.parse(ler('.claude/settings.json')).permissions;
  for (const regra of ['Bash(git push *)', 'Bash(npm publish *)', 'Bash(rm -rf *)', 'Read(/.env)', 'mcp__playwright__browser_evaluate']) assert.ok(deny.includes(regra), regra);
  assert.ok(ask.includes('Bash(git commit *)'));
  assert.ok(!allow.some((regra) => regra === 'Bash' || regra === 'Bash(*)' || deny.includes(regra)));
});

test('instruções: todo arquivo citado existe, e o AGENTS.md é a fonte única', () => {
  const instrucoes = ['AGENTS.md', 'pedidos/AGENTS.md', '.github/copilot-instructions.md', ...achar('.claude/**/*.md'), ...achar('especificacoes/**/*.md')];
  for (const arquivo of instrucoes) {
    for (const caminho of caminhosCitados(arquivo)) assert.ok(existsSync(caminho), `${arquivo} cita ${caminho}`);
  }
  // Com um CLAUDE.md na raiz, o Claude Code deixaria de ler o AGENTS.md.
  assert.ok(!existsSync(join(raiz, 'CLAUDE.md')));
  assert.match(ler('.github/copilot-instructions.md'), /AGENTS\.md/);
  assert.ok(statSync(join(raiz, '.github/copilot-instructions.md')).size < 700);
});
