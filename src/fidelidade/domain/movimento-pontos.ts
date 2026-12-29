export const EnumTipoMovimentoPontos = {
  CREDITO: 'CREDITO',
  RESGATE: 'RESGATE',
  ESTORNO: 'ESTORNO',
  ANONIMIZACAO: 'ANONIMIZACAO',
} as const;

export type EnumTipoMovimentoPontos = (typeof EnumTipoMovimentoPontos)[keyof typeof EnumTipoMovimentoPontos];

export interface DadosMovimentoPontos {
  usuarioId: number;
  pedidoId: number | null;
  tipo: EnumTipoMovimentoPontos;
  pontos: number;
}

export interface MovimentoPontos extends DadosMovimentoPontos {
  id: number;
  criadoEm: Date;
}
