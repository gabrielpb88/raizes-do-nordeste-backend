import { Module } from '@nestjs/common';
import { ProdutosModule } from '../produtos/produtos.module';
import { UnidadesModule } from '../unidades/unidades.module';
import { ConsultarSaldosUseCase } from './app/consultar-saldos.use-case';
import { ListarMovimentacoesUseCase } from './app/listar-movimentacoes.use-case';
import { RegistrarMovimentacaoEstoqueUseCase } from './app/registrar-movimentacao-estoque.use-case';
import { EstoqueRepository } from './domain/estoque.repository';
import { PrismaEstoqueRepository } from './infra/prisma-estoque.repository';
import { EstoqueController } from './interfaces/estoque.controller';

@Module({
  imports: [UnidadesModule, ProdutosModule],
  controllers: [EstoqueController],
  providers: [
    ConsultarSaldosUseCase,
    RegistrarMovimentacaoEstoqueUseCase,
    ListarMovimentacoesUseCase,
    { provide: EstoqueRepository, useClass: PrismaEstoqueRepository },
  ],
  exports: [EstoqueRepository],
})
export class EstoqueModule {}
