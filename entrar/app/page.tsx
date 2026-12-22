import Link from 'next/link';
import { Sair } from '../partes/Sair';
import { lerSessao } from '../lib/servidor';

export default async function Inicio() {
  const sessao = await lerSessao();
  if (!sessao) {
    return (
      <>
        <h1 className="text-2xl font-black">Você está fora</h1>
        <p className="mt-2 text-fraco">Entre para ver o seu crachá.</p>
        <div className="mt-6 grid gap-3">
          <Link href="/entrar" className="rounded-sm bg-[#14523d] px-4 py-2.5 text-center font-bold text-white">Entrar</Link>
          <Link href="/cadastro" className="py-2 text-center">Fazer cadastro</Link>
        </div>
      </>
    );
  }
  return (
    <>
      <h1 className="text-2xl font-black">Você está dentro</h1>
      <p className="mt-2 text-fraco">Sessão de {sessao.user.name}.</p>
      <div className="mt-6 grid gap-3">
        <Link href="/painel" className="rounded-sm bg-[#14523d] px-4 py-2.5 text-center font-bold text-white">Ver o crachá</Link>
        <Sair />
      </div>
    </>
  );
}
