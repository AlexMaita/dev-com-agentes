'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { cliente, explicar } from '../lib/cliente';

export function Sair() {
  const router = useRouter();
  const [mensagem, setMensagem] = useState('');
  async function sair() {
    const { error } = await cliente.signOut();
    if (error) return setMensagem(explicar(error));
    router.push('/');
    router.refresh();
  }
  return (
    <>
      <button onClick={sair} className="w-full rounded-sm border-2 border-fraco px-4 py-2 font-bold">Sair</button>
      <p role="alert" className="text-erro">{mensagem}</p>
    </>
  );
}
