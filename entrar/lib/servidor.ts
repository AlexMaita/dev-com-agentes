import { DatabaseSync } from 'node:sqlite';
import { headers } from 'next/headers';
import { criarAuth } from './auth';

export const auth = criarAuth(new DatabaseSync(process.env.ZELO_BANCO || '.dados/zelo.sqlite'));

export const lerSessao = async () => auth.api.getSession({ headers: await headers() });
