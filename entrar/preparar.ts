import { randomBytes } from 'node:crypto';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { getMigrations } from 'better-auth/db/migration';
import { criarAuth } from './lib/auth.ts';

/* Primeira vez: cria o segredo desta máquina e as tabelas. Depois disso, só confere. */

if (!existsSync('.env.local')) {
  writeFileSync('.env.local', `# Criado nesta máquina por preparar.ts. Não versione.\nBETTER_AUTH_SECRET=${randomBytes(32).toString('base64url')}\n`, { mode: 0o600 });
}
process.loadEnvFile('.env.local');

const arquivo = process.env.ZELO_BANCO || '.dados/zelo.sqlite';
mkdirSync(dirname(arquivo), { recursive: true });
const banco = new DatabaseSync(arquivo);
const { runMigrations } = await getMigrations(criarAuth(banco).options);
await runMigrations();
banco.close();
