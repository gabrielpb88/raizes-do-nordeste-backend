export const EnumAcaoAuditoria = {
  PEDIDO_CRIADO: 'PEDIDO_CRIADO',
  ESTOQUE_MOVIMENTADO: 'ESTOQUE_MOVIMENTADO',
  STATUS_PEDIDO_ALTERADO: 'STATUS_PEDIDO_ALTERADO',
  PEDIDO_CANCELADO: 'PEDIDO_CANCELADO',
  PONTOS_RESGATADOS: 'PONTOS_RESGATADOS',
  CONTA_FIDELIDADE_CONSULTADA: 'CONTA_FIDELIDADE_CONSULTADA',
  CONSENTIMENTO_REVOGADO: 'CONSENTIMENTO_REVOGADO',
  CLIENTE_ANONIMIZADO: 'CLIENTE_ANONIMIZADO',
} as const;

export type EnumAcaoAuditoria = (typeof EnumAcaoAuditoria)[keyof typeof EnumAcaoAuditoria];

export const ACOES_AUDITORIA: readonly EnumAcaoAuditoria[] = Object.values(EnumAcaoAuditoria);

export const EnumEntidadeAuditada = {
  PEDIDO: 'pedido',
  MOVIMENTACAO_ESTOQUE: 'movimentacao_estoque',
  MOVIMENTO_PONTOS: 'movimento_pontos',
  CONTA_FIDELIDADE: 'conta_fidelidade',
  CONSENTIMENTO: 'consentimento',
  USUARIO: 'usuario',
} as const;

export type EnumEntidadeAuditada = (typeof EnumEntidadeAuditada)[keyof typeof EnumEntidadeAuditada];

export const ENTIDADES_AUDITADAS: readonly EnumEntidadeAuditada[] = Object.values(EnumEntidadeAuditada);

export type DadosAuditados = Record<string, unknown>;

export interface EventoAuditoria {
  usuarioId: number | null;
  acao: EnumAcaoAuditoria;
  entidade: EnumEntidadeAuditada;
  entidadeId: number;
  dados: DadosAuditados;
}

export interface RegistroAuditoria {
  id: number;
  usuarioId: number | null;
  acao: EnumAcaoAuditoria;
  entidade: EnumEntidadeAuditada;
  entidadeId: string;
  dados: DadosAuditados | null;
  requestId: string;
  criadoEm: Date;
}

export interface FiltroAuditoria {
  acao?: EnumAcaoAuditoria;
  entidade?: EnumEntidadeAuditada;
  entidadeId?: string;
  usuarioId?: number;
}
