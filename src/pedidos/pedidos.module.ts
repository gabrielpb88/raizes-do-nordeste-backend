import { Module } from '@nestjs/common';
import { EstoqueModule } from '../estoque/estoque.module';
import { UnidadesModule } from '../unidades/unidades.module';
import { CriarPedidoUseCase } from './app/criar-pedido.use-case';
import { PedidoRepository } from './domain/pedido.repository';
import { ProdutoParaVendaRepository } from './domain/produto-para-venda.repository';
import { PrismaPedidoRepository } from './infra/prisma-pedido.repository';
import { PrismaProdutoParaVendaRepository } from './infra/prisma-produto-para-venda.repository';
import { PedidosController } from './interfaces/pedidos.controller';

@Module({
  imports: [UnidadesModule, EstoqueModule],
  controllers: [PedidosController],
  providers: [
    CriarPedidoUseCase,
    { provide: PedidoRepository, useClass: PrismaPedidoRepository },
    {
      provide: ProdutoParaVendaRepository,
      useClass: PrismaProdutoParaVendaRepository,
    },
  ],
  exports: [PedidoRepository],
})
export class PedidosModule {}
