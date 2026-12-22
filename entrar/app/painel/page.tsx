import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { Sair } from '../../partes/Sair';
import { lerSessao } from '../../lib/servidor';

export const metadata: Metadata = { title: 'Crachá' };

/** Página protegida. A sessão é conferida no banco a cada visita, não só pela presença do cookie. */
export default async function Painel() {
  const sessao = await lerSessao();
  if (!sessao) redirect('/entrar');
  const { user, session } = sessao;
  return (
    <>
      <h1 className="text-2xl font-black break-words">{user.name}</h1>
      <dl className="mt-4 grid gap-3">
        <div><dt className="text-sm text-fraco">E-mail</dt><dd className="break-all">{user.email}</dd></div>
        <div><dt className="text-sm text-fraco">Válido até</dt><dd>{session.expiresAt.toLocaleDateString('pt-BR')}</dd></div>
      </dl>
      <p className="mt-5 mb-6"><a href="http://127.0.0.1:4233/">Abrir o quadro de pedidos</a></p>
      <Sair />
    </>
  );
}
