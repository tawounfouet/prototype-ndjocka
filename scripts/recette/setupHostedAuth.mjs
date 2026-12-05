#!/usr/bin/env node
/* Trusted local operator utility. Never run from a browser or GitHub Actions.
 * Requires project-specific service role credentials set in shell env, not repo.
 * Creates only three clearly fictional accounts in an isolated Supabase branch.
 */
import { createClient } from '@supabase/supabase-js';
import { verifyHostedRecetteTarget } from './hostedTargetGuard.mjs';

export const ACCOUNTS = Object.freeze([
  { email: 'ndjocka.recette.admin@example.test', role: 'admin', status: 'active' },
  { email: 'ndjocka.recette.member@example.test', role: 'member', status: 'active' },
  { email: 'ndjocka.recette.suspended@example.test', role: 'admin', status: 'suspended' }
]);

async function main() {
  const ref = process.env.NDJOCKA_RECETTE_PROJECT_REF;
  const url = process.env.SUPABASE_URL;
  const confirmation = process.env.NDJOCKA_HOSTED_RECETTE_CONFIRM;
  verifyHostedRecetteTarget({ref,url,confirmation});
  const secret = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const password = process.env.NDJOCKA_LOCAL_TEST_PASSWORD;
  if (!secret || !password || password.length < 16) {
    throw new Error('Provide a project-specific secret and 16+ character test password privately');
  }
  const client = createClient(url, secret, {
    auth: { autoRefreshToken: false, persistSession: false }
  });
  const {data: members,error: memberError} = await client
    .from('ndjocka_members').select('member_ref,source_spreadsheet_id');
  if (memberError || members?.length !== 3 ||
      members.some(row => !['M001-99','M002-99','M003-99'].includes(row.member_ref) ||
                         row.source_spreadsheet_id !== 'synthetic-only')) {
    throw new Error('Refusing non-synthetic or unexpected member environment');
  }
  const {data: loans,error: loanError} = await client
    .from('ndjocka_loans').select('loan_ref,source_status');
  if (loanError || loans?.length !== 2 ||
      loans.some(row => !['TEST-LOAN-001','TEST-LOAN-002'].includes(row.loan_ref) ||
                        row.source_status !== 'SYNTHETIC_RECETTE')) {
    throw new Error('Refusing unexpected loan environment');
  }
  const {data: listed,error: listingError} = await client.auth.admin.listUsers({
    page: 1, perPage: 1000
  });
  if (listingError) throw new Error('Could not inspect synthetic Auth accounts');
  for (const account of ACCOUNTS) {
    let user = listed.users.find(item => item.email?.toLowerCase() === account.email);
    if (!user) {
      const {data,error} = await client.auth.admin.createUser({
        email: account.email,
        password,
        email_confirm: true
      });
      if (error || !data?.user) throw new Error('Could not create a synthetic Auth identity');
      user = data.user;
    }
    const {error} = await client.from('ndjocka_access').upsert({
      user_id: user.id, role: account.role, status: account.status
    }, {onConflict: 'user_id'});
    if (error) throw new Error('Could not assign synthetic access policy');
    process.stdout.write('Configured synthetic ' + account.role + '/' + account.status + '\n');
  }
  process.stdout.write('PASS: 3 synthetic Auth identities; no real user affected\n');
}

if (process.argv[1] && import.meta.url === new URL('file://' + process.argv[1]).href) {
  main().catch(error => {
    process.stderr.write('Hosted recette setup refused: ' + error.message + '\n');
    process.exitCode = 1;
  });
}
