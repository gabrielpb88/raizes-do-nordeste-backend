import { Inject, Injectable } from '@nestjs/common';
import { EstornoDePagamento } from '../../pedidos/domain/estorno-de-pagamento';
import { EstornoNaoConfirmado } from '../domain/estorno-nao-confirmado.error';
import { GatewayDePagamentoTimeout, GatewayPagamento, RespostaEstorno } from '../domain/gateway-pagamento';
import { Pagamento } from '../domain/pagamento';
import { PagamentoRepository } from '../domain/pagamento.repository';
import { comTimeout } from './com-timeout';
import { TIMEOUT_GATEWAY_MS } from './solicitar-pagamento.use-case';

@Injectable()
export class EstornoPeloGateway extends EstornoDePagamento {
  constructor(
    private readonly pagamentos: PagamentoRepository,
    private readonly gateway: GatewayPagamento,
    @Inject(TIMEOUT_GATEWAY_MS) private readonly timeoutMs: number,
  ) {
    super();
  }

  async estornarPagamentoDoPedido(pedidoId: number): Promise<number | null> {
    const ultimo = await this.pagamentos.buscarUltimoDoPedido(pedidoId);

    if (!ultimo?.podeSerEstornado()) {
      return null;
    }

    ultimo.registrarEstorno(await this.solicitarEstorno(ultimo));
    const estornado = await this.pagamentos.salvar(ultimo);

    return estornado.id!;
  }

  private async solicitarEstorno(pagamento: Pagamento): Promise<RespostaEstorno> {
    try {
      return await comTimeout(
        this.gateway.estornar({
          chaveIdempotencia: pagamento.chaveIdempotencia,
          idTransacaoExterna: pagamento.idTransacaoExterna,
          valorEmCentavos: pagamento.valorEmCentavos,
        }),
        this.timeoutMs,
      );
    } catch (erro) {
      if (erro instanceof GatewayDePagamentoTimeout) {
        throw new EstornoNaoConfirmado(pagamento.pedidoId);
      }

      throw erro;
    }
  }
}
