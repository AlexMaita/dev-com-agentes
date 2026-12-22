import type { DatabaseSync } from 'node:sqlite';
import { betterAuth } from 'better-auth';

const ENDERECOS = ['127.0.0.1:4232', 'localhost:4232'];

/** O GitHub só aparece quando as duas variáveis existem. Sem elas, a entrada é só por e-mail e senha. */
export const comGithub = Boolean(process.env.GITHUB_CLIENT_ID && process.env.GITHUB_CLIENT_SECRET);

export function criarAuth(banco: DatabaseSync) {
  return betterAuth({
    database: banco,
    // Só estes endereços valem. Com "http" escrito, o cookie não exige HTTPS, que não existe na máquina local.
    baseURL: { allowedHosts: ENDERECOS, protocol: 'http' },
    emailAndPassword: { enabled: true, minPasswordLength: 10 },
    // Ligado também fora de produção, para o teste conferir o limite que a pessoa encontra. No banco, reiniciar não zera as tentativas.
    rateLimit: { enabled: true, storage: 'database' },
    // Sem isto, o Better Auth acredita no "x-forwarded-for" que o navegador mandar, e trocar o valor zera o limite.
    // A lista vazia põe todos no mesmo limite. Atrás de um servidor de borda, troque por "trustedProxies".
    // "disableIpTracking" parece a opção certa, mas desliga o limite inteiro.
    advanced: { ipAddress: { ipAddressHeaders: [] } },
    telemetry: { enabled: false },
    ...(comGithub && { socialProviders: { github: { clientId: process.env.GITHUB_CLIENT_ID!, clientSecret: process.env.GITHUB_CLIENT_SECRET! } } }),
  });
}
