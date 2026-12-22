import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { comGithub } from '../../lib/auth';
import { lerSessao } from '../../lib/servidor';
import { EntrarComGithub } from '../../partes/EntrarComGithub';
import { Formulario } from '../../partes/Formulario';

export const metadata: Metadata = { title: 'Entrar' };

export default async function Entrar() {
  if (await lerSessao()) redirect('/painel');
  return (
    <>
      <h1 className="mb-5 text-2xl font-black">Entrar</h1>
      <Formulario tipo="entrar" />
      {comGithub && <EntrarComGithub />}
      <p className="mt-6 text-center">Primeira vez? <Link href="/cadastro">Fazer cadastro</Link></p>
    </>
  );
}
