import type { RespostaEstorno, RespostaGateway } from './gateway-pagamento';

export const EnumFormaPagamento = {
  PIX: 'PIX',
  CARTAO_CREDITO: 'CARTAO_CREDITO',
  CARTAO_DEBITO: 'CARTAO_DEBITO',
  VOUCHER_PAT: 'VOUCHER_PAT',
} as const;

export type EnumFormaPagamento = (typeof EnumFormaPagamento)[keyof typeof EnumFormaPagamento];

export const FORMAS_PAGAMENTO: readonly EnumFormaPagamento[] = Object.values(EnumFormaPagamento);

export const EnumStatusPagamento = {
  PENDENTE: 'PENDENTE',
  APROVADO: 'APROVADO',
  RECUSADO: 'RECUSADO',
  ESTORNADO: 'ESTORNADO',
} as const;

export type EnumStatusPagamento = (typeof EnumStatusPagamento)[keyof typeof EnumStatusPagamento];

export const STATUS_PAGAMENTO: readonly EnumStatusPagamento[] = Object.values(EnumStatusPagamento);

export interface DadosNovoPagamento {
  pedidoId: number;
  tentativa: number;
  chaveIdempotencia: string;
  formaPagamento: EnumFormaPagamento;
  valorEmCentavos: number;
}

interface DadosPagamento extends DadosNovoPagamento {
  status: EnumStatusPagamento;
  idTransacaoExterna: string | null;
  payloadResposta: Record<string, string> | null;
}

export interface PropriedadesPagamento extends DadosPagamento {
  id: number;
  criadoEm: Date;
}

export class Pagamento {
  private constructor(
    private readonly dados: DadosPagamento,
    readonly id?: number,
    readonly criadoEm?: Date,
  ) {}

  static criar(dados: DadosNovoPagamento): Pagamento {
    return new Pagamento({
      ...dados,
      status: EnumStatusPagamento.PENDENTE,
      idTransacaoExterna: null,
      payloadResposta: null,
    });
  }

  static restaurar({ id, criadoEm, ...dados }: PropriedadesPagamento): Pagamento {
    return new Pagamento(dados, id, criadoEm);
  }

  get pedidoId(): number {
    return this.dados.pedidoId;
  }

  get tentativa(): number {
    return this.dados.tentativa;
  }

  get chaveIdempotencia(): string {
    return this.dados.chaveIdempotencia;
  }

  get formaPagamento(): EnumFormaPagamento {
    return this.dados.formaPagamento;
  }

  get valorEmCentavos(): number {
    return this.dados.valorEmCentavos;
  }

  get status(): EnumStatusPagamento {
    return this.dados.status;
  }

  get idTransacaoExterna(): string | null {
    return this.dados.idTransacaoExterna;
  }

  get payloadResposta(): Record<string, string> | null {
    return this.dados.payloadResposta;
  }

  estaPendente(): boolean {
    return this.dados.status === EnumStatusPagamento.PENDENTE;
  }

  podeSerEstornado(): boolean {
    return this.dados.status === EnumStatusPagamento.PENDENTE || this.dados.status === EnumStatusPagamento.APROVADO;
  }

  registrarResposta(resposta: RespostaGateway): void {
    this.dados.status = resposta.status;
    this.dados.idTransacaoExterna = resposta.idTransacaoExterna;
    this.dados.payloadResposta = resposta.payload;
  }

  registrarEstorno(resposta: RespostaEstorno): void {
    this.dados.status = EnumStatusPagamento.ESTORNADO;
    this.dados.payloadResposta = resposta.payload;
  }
}
