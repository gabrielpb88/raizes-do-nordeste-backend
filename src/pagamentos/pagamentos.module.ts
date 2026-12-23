import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PagamentoMockModule } from '../pagamento-mock/pagamento-mock.module';
import { PedidosModule } from '../pedidos/pedidos.module';
import { VariaveisAmbiente } from '../shared/infra/configuracao/variaveis-ambiente';
import { SolicitarPagamentoUseCase, TIMEOUT_GATEWAY_MS } from './app/solicitar-pagamento.use-case';
import { PagamentoRepository } from './domain/pagamento.repository';
import { PrismaPagamentoRepository } from './infra/prisma-pagamento.repository';
import { PagamentosController } from './interfaces/pagamentos.controller';

@Module({
  imports: [PedidosModule, PagamentoMockModule],
  controllers: [PagamentosController],
  providers: [
    SolicitarPagamentoUseCase,
    { provide: PagamentoRepository, useClass: PrismaPagamentoRepository },
    {
      provide: TIMEOUT_GATEWAY_MS,
      useFactory: (configuracao: ConfigService<VariaveisAmbiente, true>): number =>
        configuracao.get('PAGAMENTO_TIMEOUT_MS', { infer: true }),
      inject: [ConfigService],
    },
  ],
})
export class PagamentosModule {}
