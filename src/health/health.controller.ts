import { Controller, Get, Logger } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Public } from '../auth/public.decorator.js';
import {
  HealthCheck,
  HealthCheckService,
  HealthIndicatorService,
} from '@nestjs/terminus';
import { PrismaService } from '../database/prisma.service.js';

@Public()
@ApiTags('health')
@Controller('health')
export class HealthController {
  private readonly logger = new Logger(HealthController.name);

  constructor(
    private readonly health: HealthCheckService,
    private readonly indicator: HealthIndicatorService,
    private readonly prisma: PrismaService,
  ) {}

  @Get()
  @HealthCheck()
  check() {
    return this.health.check([() => this.checkDatabase()]);
  }

  // Indicateur maison : celui de Terminus renvoie au client l'erreur de la base
  // (adresse, port), qui doit rester dans les journaux.
  private async checkDatabase() {
    const database = this.indicator.check('database');
    try {
      await this.prisma.$queryRaw`SELECT 1`;
      return database.up();
    } catch (error) {
      this.logger.error(error instanceof Error ? error.message : String(error));
      return database.down();
    }
  }
}
