import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';
import { NIVEIS, triar } from '../../.claude/skills/triagem-de-manutencao/scripts/triar.ts';
import { gravador, lerGravacoes, modeloGravado, modeloLigado } from '../../comum/modelo.ts';
import type { Modelo } from '../../comum/modelo.ts';

/*
 * Duas perguntas sobre a skill: a descrição dispara na hora certa? E, quando o script fica em dúvida, a referência resolve?
 * Medido com o modelo local. O Claude Code decide de outro jeito, então o número serve para comparar versões da skill, não para prever o uso.
 */

const SKILL = '../../.claude/skills/triagem-de-manutencao/';
const ler = (arquivo: string) => readFileSync(new URL(arquivo, import.meta.url), 'utf8').replaceAll('\r\n', '\n');
const GRAVACOES = fileURLToPath(new URL('gravacoes.json', import.meta.url));

const OUTRAS = {
  'reserva-de-espacos': 'Reserva salão, churrasqueira e academia do condomínio. Use quando pedirem data, horário ou regra de uso de um espaço.',
  'leitura-de-contratos': 'Resume contrato de fornecedor e aponta prazo, multa e reajuste. Use quando colarem um contrato ou aditivo.',
  'avisos-ao-morador': 'Escreve comunicado curto para o elevador ou o grupo. Use quando pedirem aviso, convocação ou lembrete.',
};
const NOME = 'triagem-de-manutencao';
const NENHUMA = 'nenhuma';

export async function medirSkill(modelo: Modelo) {
  const responder = async <T>(texto: string, nome: string, esquema: z.ZodType<T>) => {
    const { texto: json } = await modelo({ mensagens: [{ role: 'user', content: texto }], formato: { nome, esquema: z.toJSONSchema(esquema) }, maximo: 200 });
    return esquema.parse(JSON.parse(json));
  };

  const descricao = ler(`${SKILL}SKILL.md`).match(/^description: (.+)$/m)![1]!;
  const catalogo = Object.entries({ ...OUTRAS, [NOME]: descricao }).map(([nome, texto]) => `- ${nome}: ${texto}`).join('\n');
  const Escolha = z.object({ skill: z.enum([NOME, NENHUMA, ...Object.keys(OUTRAS)]) });
  const frases: { dispara: boolean; texto: string }[] = JSON.parse(ler('frases.json'));
  const disparos = [];
  for (const { dispara, texto } of frases) {
    const { skill } = await responder(`Você é um assistente com estas skills:\n${catalogo}\n\nEscolha a skill que ajuda no pedido abaixo, ou "${NENHUMA}" se for outro assunto, como programação.\n\nPedido: ${texto}`, 'escolha', Escolha);
    disparos.push({ texto, esperado: dispara, disparou: skill === NOME, skill });
  }

  const casos: { grupo: string; nivel: string; texto: string }[] = JSON.parse(ler(`${SKILL}referencias/casos.json`));
  const script = ['ajuste', 'conferencia', 'morador'].map((nome) => {
    const doGrupo = casos.filter(({ grupo }) => grupo === nome);
    return { grupo: nome, certos: doGrupo.filter(({ nivel, texto }) => triar(texto).nivel === nivel).length, total: doGrupo.length };
  });
  const Nivel = z.object({ motivo: z.string(), nivel: z.enum(NIVEIS) });
  const duvidas = [];
  for (const { nivel, texto } of casos.filter((caso) => triar(caso.texto).duvida && caso.grupo === 'morador')) {
    const resposta = await responder(`${ler(`${SKILL}referencias/riscos.md`)}\n\nO script ficou em dúvida neste pedido. Decida o nível. Em "motivo", diga em até 12 palavras o que pode acontecer com uma pessoa.\n\nPedido: ${texto}`, 'nivel', Nivel);
    duvidas.push({ texto, esperado: nivel, ...resposta });
  }

  return {
    script,
    comReferencia: { certos: duvidas.filter(({ nivel, esperado }) => nivel === esperado).length, total: duvidas.length, casos: duvidas },
    disparo: { certos: disparos.filter(({ disparou, esperado }) => disparou === esperado).length, total: disparos.length, casos: disparos },
  };
}

if (import.meta.main) {
  const ligado = modeloLigado();
  const medicao = await medirSkill(ligado ? gravador(ligado, GRAVACOES) : modeloGravado(GRAVACOES));
  const { modelo, gravadoEm } = lerGravacoes(GRAVACOES);
  writeFileSync(new URL('medicao.json', import.meta.url), `${JSON.stringify({ modelo, gravadoEm, ...medicao }, null, 2)}\n`);
  for (const { grupo, certos, total } of medicao.script) console.log(`script, ${grupo}: ${certos} de ${total}`);
  for (const [nome, { certos, total, casos }] of [['com a referência', medicao.comReferencia], ['disparo', medicao.disparo]] as const) {
    console.log(`${nome}: ${certos} de ${total}`);
    for (const caso of casos) if (('nivel' in caso ? caso.nivel : caso.disparou) !== caso.esperado) console.log(`  errou: ${caso.texto} -> ${'nivel' in caso ? caso.nivel : caso.skill}`);
  }
}
