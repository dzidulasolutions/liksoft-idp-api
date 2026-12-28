import { UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import argon2 from 'argon2';
import type { PrismaService } from '../database/prisma.service.js';
import { AuthService } from './auth.service.js';

describe('AuthService', () => {
  const findUnique = vi.fn();
  const service = new AuthService(
    { user: { findUnique } } as unknown as PrismaService,
    new JwtService({ secret: 'a'.repeat(32) }),
  );

  it('délivre un jeton avec les bons identifiants', async () => {
    findUnique.mockResolvedValue({
      id: '1',
      email: 'a@example.com',
      passwordHash: await argon2.hash('secret'),
    });
    const result = await service.login('a@example.com', 'secret');
    expect(result.accessToken).toBeTruthy();
  });

  it('refuse un compte inconnu', async () => {
    findUnique.mockResolvedValue(null);
    await expect(service.login('x@example.com', 'secret')).rejects.toThrow(
      UnauthorizedException,
    );
  });
});
