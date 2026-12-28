import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import argon2 from 'argon2';
import { PrismaService } from '../database/prisma.service.js';

@Injectable()
export class AuthService {
  // Comparé quand l'e-mail est inconnu, pour que la durée de réponse ne révèle
  // pas quels comptes existent.
  private readonly dummyHash = argon2.hash('compte-inexistant');

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
  ) {}

  /** @throws UnauthorizedException si les identifiants sont incorrects. */
  async login(email: string, password: string) {
    const user = await this.prisma.user.findUnique({
      where: { email: email.toLowerCase() },
    });
    const valid = await argon2.verify(
      user?.passwordHash ?? (await this.dummyHash),
      password,
    );
    if (!user || !valid) {
      throw new UnauthorizedException('Identifiants incorrects');
    }

    return {
      accessToken: await this.jwt.signAsync({
        sub: user.id,
        email: user.email,
      }),
    };
  }
}
