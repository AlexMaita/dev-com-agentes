'use client';

import { useRouter } from 'next/navigation';
import { useActionState } from 'react';
import { cliente, explicar } from '../lib/cliente';

const TEXTOS = {
  entrar: { botao: 'Entrar', esperando: 'Conferindo' },
  cadastro: { botao: 'Fazer cadastro', esperando: 'Registrando' },
};

interface Estado { mensagem: string; nome: string; email: string }

/**
 * O pedido sai do navegador, e não de uma ação no servidor: o limite de tentativas do Better Auth só vale para
 * chamadas HTTP, e uma ação no servidor passaria por fora dele.
 */
export function Formulario({ tipo }: { tipo: keyof typeof TEXTOS }) {
  const router = useRouter();
  const [estado, enviar, esperando] = useActionState(async (_: Estado, dados: FormData): Promise<Estado> => {
    const texto = (campo: string) => String(dados.get(campo) ?? '').trim();
    const [nome, email, password] = [texto('nome'), texto('email'), String(dados.get('senha') ?? '')];
    const { error } = tipo === 'entrar'
      ? await cliente.signIn.email({ email, password })
      : await cliente.signUp.email({ name: nome, email, password });
    if (!error) {
      router.push('/painel');
      router.refresh();
    }
    // O React limpa o formulário depois da ação. Nome e e-mail voltam pelo estado para a pessoa não redigitar.
    return { mensagem: error ? explicar(error) : '', nome, email };
  }, { mensagem: '', nome: '', email: '' });

  return (
    <form action={enviar} className="grid gap-4">
      {tipo === 'cadastro' && <Campo nome="nome" rotulo="Nome" autoComplete="name" defaultValue={estado.nome} />}
      <Campo nome="email" rotulo="E-mail" type="email" autoComplete="email" defaultValue={estado.email} />
      <Campo nome="senha" rotulo="Senha" type="password" minLength={tipo === 'cadastro' ? 10 : undefined}
        autoComplete={tipo === 'entrar' ? 'current-password' : 'new-password'} dica={tipo === 'cadastro' ? 'Pelo menos 10 caracteres.' : undefined} />
      {/* Some enquanto espera: a mesma mensagem duas vezes seguidas não seria lida de novo pelo leitor de tela. */}
      <p role="alert" className="min-h-6 text-erro">{esperando ? '' : estado.mensagem}</p>
      <button disabled={esperando} className="rounded-sm bg-[#14523d] px-4 py-2.5 font-bold text-white disabled:opacity-65">
        {esperando ? TEXTOS[tipo].esperando : TEXTOS[tipo].botao}
      </button>
    </form>
  );
}

function Campo({ nome, rotulo, dica, ...resto }: { nome: string; rotulo: string; dica?: string } & React.ComponentProps<'input'>) {
  return (
    <div>
      <label htmlFor={nome} className="font-bold">{rotulo}</label>
      <input id={nome} name={nome} required aria-describedby={dica && `${nome}-dica`} className="mt-1 w-full rounded-sm border border-fraco bg-campo px-3 py-2" {...resto} />
      {dica && <p id={`${nome}-dica`} className="mt-1 text-sm text-fraco">{dica}</p>}
    </div>
  );
}
