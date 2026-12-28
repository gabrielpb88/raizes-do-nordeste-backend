import type { RespostaEstorno, RespostaGateway } from './gateway-pagamento';

export const FORMAS_PAGAMENTO = ['PIX', 'CARTAO_CREDITO', 'CARTAO_DEBITO', 'VOUCHER_PAT'] as const;

export type FormaPagamento = (typeof FORMAS_PAGAMENTO)[number];

export const STATUS_PAGAMENTO = ['PENDENTE', 'APROVADO', 'RECUSADO', 'ESTORNADO'] as const;

export type StatusPagamento = (typeof STATUS_PAGAMENTO)[number];

export interface DadosNovoPagamento {
  pedidoId: number;
  tentativa: number;
  chaveIdempotencia: string;
  formaPagamento: FormaPagamento;
  valorEmCentavos: number;
}

interface DadosPagamento extends DadosNovoPagamento {
  status: StatusPagamento;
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
    return new Pagamento({ ...dados, status: 'PENDENTE', idTransacaoExterna: null, payloadResposta: null });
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

  get formaPagamento(): FormaPagamento {
    return this.dados.formaPagamento;
  }

  get valorEmCentavos(): number {
    return this.dados.valorEmCentavos;
  }

  get status(): StatusPagamento {
    return this.dados.status;
  }

  get idTransacaoExterna(): string | null {
    return this.dados.idTransacaoExterna;
  }

  get payloadResposta(): Record<string, string> | null {
    return this.dados.payloadResposta;
  }

  estaPendente(): boolean {
    return this.dados.status === 'PENDENTE';
  }

  podeSerEstornado(): boolean {
    return this.dados.status === 'PENDENTE' || this.dados.status === 'APROVADO';
  }

  registrarResposta(resposta: RespostaGateway): void {
    this.dados.status = resposta.status;
    this.dados.idTransacaoExterna = resposta.idTransacaoExterna;
    this.dados.payloadResposta = resposta.payload;
  }

  registrarEstorno(resposta: RespostaEstorno): void {
    this.dados.status = 'ESTORNADO';
    this.dados.payloadResposta = resposta.payload;
  }
}
