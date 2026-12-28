export const ACOES_AUDITORIA = [
  'PEDIDO_CRIADO',
  'ESTOQUE_MOVIMENTADO',
  'STATUS_PEDIDO_ALTERADO',
  'PEDIDO_CANCELADO',
] as const;

export type AcaoAuditoria = (typeof ACOES_AUDITORIA)[number];

export const ENTIDADES_AUDITADAS = ['pedido', 'movimentacao_estoque'] as const;

export type EntidadeAuditada = (typeof ENTIDADES_AUDITADAS)[number];

export type DadosAuditados = Record<string, unknown>;

export interface EventoAuditoria {
  usuarioId: number | null;
  acao: AcaoAuditoria;
  entidade: EntidadeAuditada;
  entidadeId: number;
  dados: DadosAuditados;
}

export interface RegistroAuditoria {
  id: number;
  usuarioId: number | null;
  acao: AcaoAuditoria;
  entidade: EntidadeAuditada;
  entidadeId: string;
  dados: DadosAuditados | null;
  requestId: string;
  criadoEm: Date;
}

export interface FiltroAuditoria {
  acao?: AcaoAuditoria;
  entidade?: EntidadeAuditada;
  entidadeId?: string;
  usuarioId?: number;
}
