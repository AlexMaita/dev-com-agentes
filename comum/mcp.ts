import { readFileSync } from 'node:fs';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';

export interface ClienteMcp {
  ferramentas(): Promise<{ name: string; description?: string; inputSchema: object }[]>;
  chamar(nome: string, argumentos?: Record<string, unknown>): Promise<{ texto: string; erro: boolean }>;
  fechar(): Promise<void>;
}

/** Liga um servidor descrito em .mcp.json e conversa com ele por entrada e saída padrão. */
export async function ligarMcp(servidor: 'playwright' | 'context7', argumentosExtras: string[] = []): Promise<ClienteMcp> {
  const { mcpServers } = JSON.parse(readFileSync(new URL('../.mcp.json', import.meta.url), 'utf8'));
  const { command, args } = mcpServers[servidor];
  const cliente = new Client({ name: 'dev-com-agentes', version: '1.0.0' });
  await cliente.connect(new StdioClientTransport({ command, args: [...args, ...argumentosExtras], stderr: 'ignore' }), { timeout: 120_000 });
  return {
    ferramentas: async () => (await cliente.listTools()).tools,
    async chamar(nome, argumentos = {}) {
      const { content, isError } = await cliente.callTool({ name: nome, arguments: argumentos }, undefined, { timeout: 90_000 }) as { content: { type: string; text?: string }[]; isError?: boolean };
      return { texto: content.map((parte) => parte.text ?? '').join('\n'), erro: isError === true };
    },
    fechar: () => cliente.close(),
  };
}
