import test from 'node:test';
import assert from 'node:assert/strict';
import { verifyHostedRecetteTarget, REAL_NDJOCKA_PROJECT_REF }
  from '../../scripts/recette/hostedTargetGuard.mjs';
import { ACCOUNTS } from '../../scripts/recette/setupHostedAuth.mjs';

const valid = {
  ref: 'abcdefghijklmnopqrst',
  url: 'https://abcdefghijklmnopqrst.supabase.co/',
  confirmation: 'SYNTHETIC_ONLY'
};

test('accepts only a separate explicitly acknowledged Supabase project', () => {
  assert.equal(verifyHostedRecetteTarget(valid), true);
  for (const input of [
    {...valid, ref: REAL_NDJOCKA_PROJECT_REF,
      url: 'https://' + REAL_NDJOCKA_PROJECT_REF + '.supabase.co/'},
    {...valid, confirmation: undefined},
    {...valid, url: 'https://bad.example.com/'},
    {...valid, url: 'http://' + valid.ref + '.supabase.co/'},
    {...valid, url: valid.url + 'path'},
    {...valid, ref: ''},
    {...valid, url: valid.url + '?key=secret'}
  ]) assert.throws(() => verifyHostedRecetteTarget(input));
});

test('every configured identity is unmistakably synthetic and least privileged', () => {
  assert.equal(ACCOUNTS.length, 3);
  assert.deepEqual(ACCOUNTS.map(({role,status}) => role + '/' + status), [
    'admin/active','member/active','admin/suspended'
  ]);
  assert.ok(ACCOUNTS.every(({email}) => email.endsWith('@example.test')));
});
