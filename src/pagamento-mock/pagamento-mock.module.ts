import { Module } from '@nestjs/common';
import { GatewayPagamento } from '../pagamentos/domain/gateway-pagamento';
import { GatewayPagamentoMock } from './infra/gateway-pagamento-mock';

@Module({
  providers: [{ provide: GatewayPagamento, useClass: GatewayPagamentoMock }],
  exports: [GatewayPagamento],
})
export class PagamentoMockModule {}
