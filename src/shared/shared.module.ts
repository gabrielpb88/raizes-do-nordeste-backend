import { Global, MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { APP_FILTER, APP_PIPE } from '@nestjs/core';
import { Auditoria } from './app/auditoria';
import { ListarAuditoriaUseCase } from './app/listar-auditoria.use-case';
import { UnitOfWork } from './app/unit-of-work';
import { PrismaAuditoria } from './infra/auditoria/prisma-auditoria';
import { RequestContext } from './infra/contexto/request-context';
import { PrismaUnitOfWork } from './infra/prisma/prisma-unit-of-work';
import { PrismaService } from './infra/prisma/prisma.service';
import { AuditoriaController } from './interfaces/auditoria/auditoria.controller';
import { GlobalExceptionFilter } from './interfaces/erros/global-exception.filter';
import { RequestIdMiddleware } from './interfaces/request-id.middleware';
import { criarPipeValidacao } from './interfaces/validacao/pipe-validacao';

@Global()
@Module({
  controllers: [AuditoriaController],
  providers: [
    RequestContext,
    PrismaService,
    { provide: UnitOfWork, useClass: PrismaUnitOfWork },
    { provide: Auditoria, useClass: PrismaAuditoria },
    ListarAuditoriaUseCase,
    { provide: APP_FILTER, useClass: GlobalExceptionFilter },
    { provide: APP_PIPE, useFactory: criarPipeValidacao },
  ],
  exports: [RequestContext, PrismaService, UnitOfWork, Auditoria],
})
export class SharedModule implements NestModule {
  configure(consumidor: MiddlewareConsumer): void {
    consumidor.apply(RequestIdMiddleware).forRoutes('*caminho');
  }
}
