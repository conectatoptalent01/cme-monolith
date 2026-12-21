/// <reference types="jest" />
import 'reflect-metadata';
import { HttpException } from '@nestjs/common';
import { AuthApiError } from '@supabase/supabase-js';
import { AuthService } from './auth-service.service';

/** Errores de registro: deben llegar al usuario con un motivo claro, no como "Internal Server Error". */
describe('Registro: errores claros', () => {
  const svc: any = Object.create(AuthService.prototype);
  svc.log = { error: jest.fn() };

  const status = (fn: () => void) => {
    try { fn(); } catch (e: any) { return [e instanceof HttpException ? e.getStatus() : 0, e.message]; }
    return [null, null];
  };

  it('límite de correos de Supabase → 429 email_rate_limit', () => {
    const err = new AuthApiError('email rate limit exceeded', 429, 'over_email_send_rate_limit');
    expect(status(() => svc.failSignup(err, 'signup_failed', 'a@b.com'))).toEqual([429, 'email_rate_limit']);
  });

  it('correo ya registrado → 409', () => {
    const err = new AuthApiError('User already registered', 422, 'user_already_exists');
    expect(status(() => svc.failSignup(err, 'signup_failed', 'a@b.com'))).toEqual([409, 'email_already_registered']);
  });

  it('contraseña débil → 400 weak_password', () => {
    const err = new AuthApiError('Password should be at least 6 characters', 422, 'weak_password');
    expect(status(() => svc.failSignup(err, 'signup_failed', 'a@b.com'))).toEqual([400, 'weak_password']);
  });

  it('el log nunca incluye la contraseña', () => {
    svc.log.error.mockClear();
    status(() => svc.failSignup(new Error('boom'), 'signup_failed', 'a@b.com'));
    expect(String(svc.log.error.mock.calls[0][0])).not.toMatch(/password/i);
  });
});
