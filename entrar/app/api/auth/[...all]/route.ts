import { toNextJsHandler } from 'better-auth/next-js';
import { auth } from '../../../../lib/servidor';

export const { GET, POST } = toNextJsHandler(auth);
