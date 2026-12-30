import { Module } from '@nestjs/common';
import { UnidadesModule } from '../unidades/unidades.module';
import { ConsultarVendasPorCanalUseCase } from './app/consultar-vendas-por-canal.use-case';
import { ConsultarVendasPorProdutoUseCase } from './app/consultar-vendas-por-produto.use-case';
import { ConsultarVendasPorUnidadeUseCase } from './app/consultar-vendas-por-unidade.use-case';
import { PrepararFiltroDeVendas } from './app/preparar-filtro-de-vendas';
import { RelatorioVendasRepository } from './domain/relatorio-vendas.repository';
import { PrismaRelatorioVendasRepository } from './infra/prisma-relatorio-vendas.repository';
import { RelatoriosController } from './interfaces/relatorios.controller';

@Module({
  imports: [UnidadesModule],
  controllers: [RelatoriosController],
  providers: [
    PrepararFiltroDeVendas,
    ConsultarVendasPorUnidadeUseCase,
    ConsultarVendasPorCanalUseCase,
    ConsultarVendasPorProdutoUseCase,
    { provide: RelatorioVendasRepository, useClass: PrismaRelatorioVendasRepository },
  ],
})
export class RelatoriosModule {}
