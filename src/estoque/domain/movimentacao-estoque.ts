import { QuantidadeInvalida } from './quantidade-invalida.error';

export const EnumTipoMovimentacao = {
  ENTRADA: 'ENTRADA',
  SAIDA: 'SAIDA',
  ESTORNO: 'ESTORNO',
} as const;

export type EnumTipoMovimentacao = (typeof EnumTipoMovimentacao)[keyof typeof EnumTipoMovimentacao];

export const TIPOS_MOVIMENTACAO: readonly EnumTipoMovimentacao[] = Object.values(EnumTipoMovimentacao);

export const TIPOS_MOVIMENTACAO_MANUAL = [EnumTipoMovimentacao.ENTRADA, EnumTipoMovimentacao.SAIDA] as const;

export type TipoMovimentacaoManual = (typeof TIPOS_MOVIMENTACAO_MANUAL)[number];

export interface DadosMovimentacao {
  unidadeId: number;
  produtoId: number;
  tipo: EnumTipoMovimentacao;
  quantidade: number;
  usuarioId: number | null;
  pedidoId: number | null;
}

export interface PropriedadesMovimentacao extends DadosMovimentacao {
  id: number;
  criadoEm: Date;
}

export class MovimentacaoEstoque {
  private constructor(
    private readonly dados: DadosMovimentacao,
    readonly id?: number,
    readonly criadoEm?: Date,
  ) {}

  static criar(dados: DadosMovimentacao): MovimentacaoEstoque {
    if (!Number.isInteger(dados.quantidade) || dados.quantidade <= 0) {
      throw new QuantidadeInvalida();
    }

    return new MovimentacaoEstoque({ ...dados });
  }

  static restaurar({ id, criadoEm, ...dados }: PropriedadesMovimentacao): MovimentacaoEstoque {
    return new MovimentacaoEstoque(dados, id, criadoEm);
  }

  get unidadeId(): number {
    return this.dados.unidadeId;
  }

  get produtoId(): number {
    return this.dados.produtoId;
  }

  get tipo(): EnumTipoMovimentacao {
    return this.dados.tipo;
  }

  get quantidade(): number {
    return this.dados.quantidade;
  }

  get usuarioId(): number | null {
    return this.dados.usuarioId;
  }

  get pedidoId(): number | null {
    return this.dados.pedidoId;
  }

  aumentaOSaldo(): boolean {
    return this.dados.tipo !== EnumTipoMovimentacao.SAIDA;
  }
}
