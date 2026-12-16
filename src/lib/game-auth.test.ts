import { describe, expect, it } from 'vitest';
import { injectGameAuthBridge, isAuthControlText } from './game-auth';

describe('in-game FarlandGames login bridge', () => {
  it('recognizes sign-in and registration controls in several languages', () => {
    expect(isAuthControlText('Sign in')).toBe(true);
    expect(isAuthControlText('Iniciar sessão')).toBe(true);
    expect(isAuthControlText('Criar conta')).toBe(true);
    expect(isAuthControlText('Connexion')).toBe(true);
  });

  it('does not mistake sign-out or unrelated controls for login', () => {
    expect(isAuthControlText('Sign out')).toBe(false);
    expect(isAuthControlText('Sair')).toBe(false);
    expect(isAuthControlText('Start game')).toBe(false);
  });

  it('injects the bridge once into uploaded HTML', () => {
    const result = injectGameAuthBridge('<html><body><button>Sign in</button></body></html>');
    expect(result.match(/data-farland-auth-bridge/g)).toHaveLength(1);
    expect(injectGameAuthBridge(result)).toBe(result);
  });
});
