export const TIPOS_MOVIMENTO_PONTOS = ['CREDITO', 'RESGATE', 'ESTORNO', 'ANONIMIZACAO'] as const;

export type TipoMovimentoPontos = (typeof TIPOS_MOVIMENTO_PONTOS)[number];

export interface DadosMovimentoPontos {
  usuarioId: number;
  pedidoId: number | null;
  tipo: TipoMovimentoPontos;
  pontos: number;
}

export interface MovimentoPontos extends DadosMovimentoPontos {
  id: number;
  criadoEm: Date;
}
