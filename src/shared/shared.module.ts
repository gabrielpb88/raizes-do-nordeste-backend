import { Global, MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { APP_FILTER, APP_PIPE } from '@nestjs/core';
import { UnitOfWork } from './app/unit-of-work';
import { RequestContext } from './infra/contexto/request-context';
import { PrismaUnitOfWork } from './infra/prisma/prisma-unit-of-work';
import { PrismaService } from './infra/prisma/prisma.service';
import { GlobalExceptionFilter } from './interfaces/erros/global-exception.filter';
import { RequestIdMiddleware } from './interfaces/request-id.middleware';
import { criarPipeValidacao } from './interfaces/validacao/pipe-validacao';

@Global()
@Module({
  providers: [
    RequestContext,
    PrismaService,
    { provide: UnitOfWork, useClass: PrismaUnitOfWork },
    { provide: APP_FILTER, useClass: GlobalExceptionFilter },
    { provide: APP_PIPE, useFactory: criarPipeValidacao },
  ],
  exports: [RequestContext, PrismaService, UnitOfWork],
})
export class SharedModule implements NestModule {
  configure(consumidor: MiddlewareConsumer): void {
    consumidor.apply(RequestIdMiddleware).forRoutes('*caminho');
  }
}
