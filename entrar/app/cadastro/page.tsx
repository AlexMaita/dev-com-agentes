import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { lerSessao } from '../../lib/servidor';
import { Formulario } from '../../partes/Formulario';

export const metadata: Metadata = { title: 'Fazer cadastro' };

export default async function Cadastro() {
  if (await lerSessao()) redirect('/painel');
  return (
    <>
      <h1 className="mb-5 text-2xl font-black">Fazer cadastro</h1>
      <Formulario tipo="cadastro" />
      <p className="mt-6 text-center">Já tem cadastro? <Link href="/entrar">Entrar</Link></p>
    </>
  );
}
