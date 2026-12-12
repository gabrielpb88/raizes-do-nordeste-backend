import { Module } from '@nestjs/common';
import { AlterarSituacaoUnidadeUseCase } from './app/alterar-situacao-unidade.use-case';
import { BuscarUnidadeUseCase } from './app/buscar-unidade.use-case';
import { CriarUnidadeUseCase } from './app/criar-unidade.use-case';
import { ListarUnidadesUseCase } from './app/listar-unidades.use-case';
import { SubstituirUnidadeUseCase } from './app/substituir-unidade.use-case';
import { UnidadeRepository } from './domain/unidade.repository';
import { PrismaUnidadeRepository } from './infra/prisma-unidade.repository';
import { UnidadesController } from './interfaces/unidades.controller';

@Module({
  controllers: [UnidadesController],
  providers: [
    ListarUnidadesUseCase,
    BuscarUnidadeUseCase,
    CriarUnidadeUseCase,
    SubstituirUnidadeUseCase,
    AlterarSituacaoUnidadeUseCase,
    { provide: UnidadeRepository, useClass: PrismaUnidadeRepository },
  ],
  exports: [UnidadeRepository, BuscarUnidadeUseCase],
})
export class UnidadesModule {}
