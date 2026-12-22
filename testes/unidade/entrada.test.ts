import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { test } from 'node:test';
import { getMigrations } from 'better-auth/db/migration';
import { criarAuth } from '../../entrar/lib/auth.ts';

process.env.BETTER_AUTH_SECRET ??= 'segredo-usado-so-nos-testes-deste-projeto';
const PESSOA = { name: 'Pessoa de Teste', email: 'pessoa@example.com', password: 'cadeado-verde-42' };

async function entrada() {
  const banco = new DatabaseSync(':memory:');
  const auth = criarAuth(banco);
  await (await getMigrations(auth.options)).runMigrations();
  const chamar = async (caminho: string, { corpo, cookie = '', host = '127.0.0.1:4232', origem = `http://${host}`, cabecalhos = {} }: { corpo?: object; cookie?: string; host?: string; origem?: string; cabecalhos?: Record<string, string> } = {}) => {
    const resposta = await auth.handler(new Request(`http://${host}/api/auth${caminho}`, {
      method: corpo ? 'POST' : 'GET',
      headers: { 'Content-Type': 'application/json', Host: host, Origin: origem, Cookie: cookie, ...cabecalhos },
      ...(corpo && { body: JSON.stringify(corpo) }),
    }));
    return { status: resposta.status, dados: await resposta.json().catch(() => null), cookies: resposta.headers.getSetCookie() };
  };
  return { banco, chamar };
}
const soValor = (cookies: string[]) => cookies.map((cookie) => cookie.split(';')[0]).join('; ');

test('entrada: cadastro abre a sessão, e a senha não fica legível no banco', async () => {
  const { banco, chamar } = await entrada();
  const { status, cookies } = await chamar('/sign-up/email', { corpo: PESSOA });
  assert.equal(status, 200);
  assert.match(cookies[0]!, /HttpOnly/);
  assert.match(cookies[0]!, /SameSite=Lax/);

  const sessao = await chamar('/get-session', { cookie: soValor(cookies) });
  assert.equal(sessao.dados.user.email, PESSOA.email);
  assert.ok(!JSON.stringify(banco.prepare('select * from account').all()).includes(PESSOA.password));
});

test('entrada: senha errada e e-mail desconhecido recebem a mesma resposta', async () => {
  const { chamar } = await entrada();
  await chamar('/sign-up/email', { corpo: PESSOA });
  const errada = await chamar('/sign-in/email', { corpo: { email: PESSOA.email, password: 'outra-senha-99' } });
  const desconhecido = await chamar('/sign-in/email', { corpo: { email: 'ninguem@example.com', password: 'outra-senha-99' } });
  assert.deepEqual([errada.status, errada.dados.code], [401, 'INVALID_EMAIL_OR_PASSWORD']);
  assert.deepEqual([desconhecido.status, desconhecido.dados], [errada.status, errada.dados]);
});

test('entrada: senha curta e e-mail repetido são recusados', async () => {
  const { chamar } = await entrada();
  assert.equal((await chamar('/sign-up/email', { corpo: { ...PESSOA, password: 'curta' } })).dados.code, 'PASSWORD_TOO_SHORT');
  await chamar('/sign-up/email', { corpo: PESSOA });
  assert.equal((await chamar('/sign-up/email', { corpo: PESSOA })).dados.code, 'USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL');
});

test('entrada: sair encerra a sessão no servidor, não só no navegador', async () => {
  const { chamar } = await entrada();
  const cookie = soValor((await chamar('/sign-up/email', { corpo: PESSOA })).cookies);
  assert.equal((await chamar('/sign-out', { corpo: {}, cookie })).status, 200);
  assert.equal((await chamar('/get-session', { cookie })).dados, null);
});

test('entrada: a quarta tentativa seguida espera', async () => {
  const { chamar } = await entrada();
  const tentar = () => chamar('/sign-in/email', { corpo: { email: PESSOA.email, password: 'outra-senha-99' } });
  assert.deepEqual([(await tentar()).status, (await tentar()).status, (await tentar()).status, (await tentar()).status], [401, 401, 401, 429]);
});

test('entrada: trocar o cabeçalho de endereço não dá tentativa nova', async () => {
  const { chamar } = await entrada();
  const respostas = [];
  for (let i = 1; i <= 4; i++) {
    respostas.push((await chamar('/sign-in/email', { corpo: { email: PESSOA.email, password: 'outra-senha-99' }, cabecalhos: { 'x-forwarded-for': `203.0.113.${i}` } })).status);
  }
  assert.deepEqual(respostas, [401, 401, 401, 429]);
});

test('entrada: outra origem e outro endereço são recusados', async () => {
  const { chamar } = await entrada();
  const cookie = soValor((await chamar('/sign-up/email', { corpo: PESSOA })).cookies);
  assert.equal((await chamar('/sign-out', { corpo: {}, cookie, origem: 'http://outra-pagina.example' })).status, 403);
  await assert.rejects(chamar('/get-session', { host: 'zelo.example' }));
});
