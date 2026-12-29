import { EnumFormaPagamento, EnumStatusPagamento } from './pagamento';

export interface Cobranca {
  chaveIdempotencia: string;
  valorEmCentavos: number;
  formaPagamento: EnumFormaPagamento;
}

export interface RespostaGateway {
  status: typeof EnumStatusPagamento.APROVADO | typeof EnumStatusPagamento.RECUSADO;
  idTransacaoExterna: string;
  payload: Record<string, string>;
}

export interface Estorno {
  chaveIdempotencia: string;
  idTransacaoExterna: string | null;
  valorEmCentavos: number;
}

export interface RespostaEstorno {
  idEstorno: string;
  payload: Record<string, string>;
}

export class GatewayDePagamentoTimeout extends Error {
  constructor() {
    super('O gateway de pagamento não respondeu dentro do tempo limite.');
    this.name = 'GatewayDePagamentoTimeout';
  }
}

export abstract class GatewayPagamento {
  abstract consultar(chaveIdempotencia: string): Promise<RespostaGateway | null>;

  abstract cobrar(cobranca: Cobranca): Promise<RespostaGateway>;

  abstract estornar(estorno: Estorno): Promise<RespostaEstorno>;
}
