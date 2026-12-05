import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';

const PUBLIC_KEY_NAMES = [
  'VITE_SUPABASE_PUBLISHABLE_KEY',
  'VITE_SUPABASE_ANON_KEY',
  'VITE_PUBLIC_SUPABASE_ANON_KEY'
];

function assertNoPrivilegedKey(env) {
  for (const name of PUBLIC_KEY_NAMES) {
    const key = env[name];
    if (!key) continue;
    if (key.startsWith('sb_secret_')) {
      throw new Error(name + ' must not contain a Supabase secret key. Use a publishable key.');
    }
    // Legacy JWTs encode their role in the payload. Fail the build on service_role tokens.
    if (key.split('.').length === 3) {
      try {
        const payload = JSON.parse(Buffer.from(key.split('.')[1], 'base64url').toString('utf8'));
        if (payload.role === 'service_role') {
          throw new Error(name + ' contains service_role privileges; refuse to build client bundle.');
        }
      } catch (error) {
        if (error instanceof Error && error.message.includes('service_role')) throw error;
      }
    }
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  assertNoPrivilegedKey(env);
  return {
    plugins: [react()],
    resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
    test: { environment: 'node', exclude: ['e2e/**', 'node_modules/**', 'tests/hosted_recette/**'] }
  };
});
