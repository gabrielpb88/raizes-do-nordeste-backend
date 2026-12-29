import { Module } from '@nestjs/common';
import { AderirFidelidadeUseCase } from './app/aderir-fidelidade.use-case';
import { ConsultarContaFidelidadeUseCase } from './app/consultar-conta-fidelidade.use-case';
import { ConsultarContaPorCpfUseCase } from './app/consultar-conta-por-cpf.use-case';
import { ListarMovimentosPontosUseCase } from './app/listar-movimentos-pontos.use-case';
import { ProgramaDeFidelidade } from './app/programa-de-fidelidade';
import { RevogarConsentimentoFidelidadeUseCase } from './app/revogar-consentimento-fidelidade.use-case';
import { ConsentimentoRepository } from './domain/consentimento.repository';
import { ContaFidelidadeRepository } from './domain/conta-fidelidade.repository';
import { PrismaConsentimentoRepository } from './infra/prisma-consentimento.repository';
import { PrismaContaFidelidadeRepository } from './infra/prisma-conta-fidelidade.repository';
import { FidelidadeController } from './interfaces/fidelidade.controller';

@Module({
  controllers: [FidelidadeController],
  providers: [
    AderirFidelidadeUseCase,
    ConsultarContaFidelidadeUseCase,
    ConsultarContaPorCpfUseCase,
    ListarMovimentosPontosUseCase,
    RevogarConsentimentoFidelidadeUseCase,
    ProgramaDeFidelidade,
    { provide: ContaFidelidadeRepository, useClass: PrismaContaFidelidadeRepository },
    { provide: ConsentimentoRepository, useClass: PrismaConsentimentoRepository },
  ],
  exports: [ProgramaDeFidelidade],
})
export class FidelidadeModule {}
