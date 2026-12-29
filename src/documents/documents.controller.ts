import {
  BadRequestException,
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiBody, ApiConsumes, ApiTags } from '@nestjs/swagger';
import type { AuthUser } from '../auth/auth-user.js';
import { CurrentUser } from '../auth/current-user.decorator.js';
import { ConfirmCategoryDto } from './confirm-category.dto.js';
import { DocumentsService } from './documents.service.js';
import type { UploadedDocument } from './documents.service.js';
import { ProcessingService } from './processing.service.js';

@ApiTags('documents')
@ApiBearerAuth()
@Controller('documents')
export class DocumentsController {
  constructor(
    private readonly documents: DocumentsService,
    private readonly processing: ProcessingService,
  ) {}

  @Post(':id/process')
  @HttpCode(202)
  process(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.processing.enqueue(user.id, id);
  }

  @Patch(':id/category')
  confirmCategory(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ConfirmCategoryDto,
  ) {
    return this.documents.confirmCategory(user.id, id, dto.category);
  }

  @Post(':id/classify')
  @HttpCode(200)
  reclassify(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.documents.reclassify(user.id, id);
  }

  @Get(':id/result')
  findResult(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.documents.findResult(user.id, id);
  }

  @Post()
  @UseInterceptors(FileInterceptor('file'))
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['file'],
      properties: { file: { type: 'string', format: 'binary' } },
    },
  })
  create(
    @CurrentUser() user: AuthUser,
    @UploadedFile() file?: UploadedDocument,
  ) {
    if (!file) throw new BadRequestException('Champ "file" manquant');
    return this.documents.create(user.id, file);
  }

  @Get()
  findAll(@CurrentUser() user: AuthUser) {
    return this.documents.findAll(user.id);
  }

  @Get(':id')
  findOne(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.documents.findOne(user.id, id);
  }
}
