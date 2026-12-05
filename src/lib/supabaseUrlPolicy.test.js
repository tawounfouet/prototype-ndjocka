import { describe, it, expect } from 'vitest';
import { allowedSupabaseUrl, isSupabaseLoopback } from './supabaseUrlPolicy';

describe('URL Supabase - HTTP strictement limité à la recette', () => {
  it('autorise uniquement le loopback exact en mode développement', () => {
    expect(allowedSupabaseUrl('http://127.0.0.1:54321', true)).toBe(true);
    expect(isSupabaseLoopback('http://127.0.0.1:54321/')).toBe(true);
    expect(allowedSupabaseUrl('http://127.0.0.1:54321', false)).toBe(false);
  });

  it('refuse HTTP distant et les variations de loopback non approuvées', () => {
    for (const url of [
      'http://localhost:54321',
      'http://127.0.0.1:54322',
      'http://127.0.0.1:54321/rest/v1',
      'http://0.0.0.0:54321',
      'http://supabase.example.test',
      'http://127.0.0.1:54321.evil.test',
      'http://127.0.0.1:54321@evil.test'
    ]) {
      expect(allowedSupabaseUrl(url, true)).toBe(false);
    }
  });

  it('autorise HTTPS et rejette les schémas ou URL invalides', () => {
    expect(allowedSupabaseUrl('https://example.supabase.co', false)).toBe(true);
    expect(allowedSupabaseUrl('https://example.supabase.co', true)).toBe(true);
    expect(allowedSupabaseUrl('javascript:alert(1)', true)).toBe(false);
    expect(allowedSupabaseUrl('', true)).toBe(false);
    expect(allowedSupabaseUrl(null, true)).toBe(false);
  });
});
