import {
  ConflictException,
  Injectable,
  NotFoundException,
  OnModuleInit,
} from '@nestjs/common';
import { PrismaService } from '../database/prisma.service.js';
import type { CreateCategoryDto, UpdateCategoryDto } from './category.dto.js';
import { classify } from './classifier.js';
import { DEFAULT_CATEGORIES } from './default-categories.js';

@Injectable()
export class CategoriesService implements OnModuleInit {
  constructor(private readonly prisma: PrismaService) {}

  async onModuleInit(): Promise<void> {
    if ((await this.prisma.category.count()) === 0) {
      await this.prisma.category.createMany({
        data: DEFAULT_CATEGORIES,
        skipDuplicates: true,
      });
    }
  }

  findAll() {
    return this.prisma.category.findMany({ orderBy: { name: 'asc' } });
  }

  /** @throws ConflictException si le code est déjà utilisé. */
  async create(data: CreateCategoryDto) {
    if (await this.prisma.category.count({ where: { code: data.code } })) {
      throw new ConflictException('Ce code de catégorie existe déjà');
    }
    return this.prisma.category.create({ data });
  }

  async update(id: string, data: UpdateCategoryDto) {
    if (!(await this.prisma.category.count({ where: { id } }))) {
      throw new NotFoundException('Catégorie introuvable');
    }
    return this.prisma.category.update({ where: { id }, data });
  }

  /** @throws NotFoundException si le code est inconnu. */
  async findByCode(code: string) {
    const category = await this.prisma.category.findUnique({
      where: { code },
    });
    if (!category) throw new NotFoundException('Catégorie inconnue');
    return category;
  }

  async classify(text: string) {
    return classify(text, await this.prisma.category.findMany());
  }
}
