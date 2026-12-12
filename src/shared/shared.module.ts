import { Global, MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { APP_FILTER, APP_PIPE } from '@nestjs/core';
import { UnidadeDeTrabalho } from './app/unidade-de-trabalho';
import { ContextoRequisicao } from './infra/contexto/contexto-requisicao';
import { PrismaUnidadeDeTrabalho } from './infra/prisma/prisma-unidade-de-trabalho';
import { PrismaService } from './infra/prisma/prisma.service';
import { FiltroGlobalErros } from './interfaces/erros/filtro-global-erros';
import { IdRequisicaoMiddleware } from './interfaces/id-requisicao.middleware';
import { criarPipeValidacao } from './interfaces/validacao/pipe-validacao';

@Global()
@Module({
  providers: [
    ContextoRequisicao,
    PrismaService,
    { provide: UnidadeDeTrabalho, useClass: PrismaUnidadeDeTrabalho },
    { provide: APP_FILTER, useClass: FiltroGlobalErros },
    { provide: APP_PIPE, useFactory: criarPipeValidacao },
  ],
  exports: [ContextoRequisicao, PrismaService, UnidadeDeTrabalho],
})
export class SharedModule implements NestModule {
  configure(consumidor: MiddlewareConsumer): void {
    consumidor.apply(IdRequisicaoMiddleware).forRoutes('*caminho');
  }
}
