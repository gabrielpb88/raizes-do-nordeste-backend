import { FormaPagamento } from './pagamento';

export interface Cobranca {
  chaveIdempotencia: string;
  valorEmCentavos: number;
  formaPagamento: FormaPagamento;
}

export interface RespostaGateway {
  status: 'APROVADO' | 'RECUSADO';
  idTransacaoExterna: string;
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
}
