import { fileURLToPath } from 'node:url';
import type { NextConfig } from 'next';

const configuracao: NextConfig = {
  poweredByHeader: false,
  // A raiz é a do repositório, onde ficam o lockfile e o node_modules dos dois aplicativos.
  turbopack: { root: fileURLToPath(new URL('..', import.meta.url)) },
};

export default configuracao;
