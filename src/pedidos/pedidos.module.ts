import { forwardRef, Module } from '@nestjs/common';
import { EstoqueModule } from '../estoque/estoque.module';
import { FidelidadeModule } from '../fidelidade/fidelidade.module';
import { PagamentosModule } from '../pagamentos/pagamentos.module';
import { UnidadesModule } from '../unidades/unidades.module';
import { AlterarStatusPedidoUseCase } from './app/alterar-status-pedido.use-case';
import { BuscarPedidoUseCase } from './app/buscar-pedido.use-case';
import { CancelarPedidoUseCase } from './app/cancelar-pedido.use-case';
import { CriarPedidoUseCase } from './app/criar-pedido.use-case';
import { ListarFilaDaCozinhaUseCase } from './app/listar-fila-da-cozinha.use-case';
import { ListarPedidosUseCase } from './app/listar-pedidos.use-case';
import { PedidoRepository } from './domain/pedido.repository';
import { ProdutoParaVendaRepository } from './domain/produto-para-venda.repository';
import { PrismaPedidoRepository } from './infra/prisma-pedido.repository';
import { PrismaProdutoParaVendaRepository } from './infra/prisma-produto-para-venda.repository';
import { PedidosController } from './interfaces/pedidos.controller';

@Module({
  imports: [UnidadesModule, EstoqueModule, FidelidadeModule, forwardRef(() => PagamentosModule)],
  controllers: [PedidosController],
  providers: [
    CriarPedidoUseCase,
    ListarPedidosUseCase,
    ListarFilaDaCozinhaUseCase,
    BuscarPedidoUseCase,
    AlterarStatusPedidoUseCase,
    CancelarPedidoUseCase,
    { provide: PedidoRepository, useClass: PrismaPedidoRepository },
    {
      provide: ProdutoParaVendaRepository,
      useClass: PrismaProdutoParaVendaRepository,
    },
  ],
  exports: [PedidoRepository],
})
export class PedidosModule {}
