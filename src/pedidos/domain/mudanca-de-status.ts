import { EnumStatusPedido } from './pedido';

export interface MudancaDeStatus {
  pedidoId: number;
  statusAnterior: EnumStatusPedido | null;
  statusNovo: EnumStatusPedido;
  usuarioId: number | null;
}

export interface MudancaDeStatusRegistrada {
  statusAnterior: EnumStatusPedido | null;
  statusNovo: EnumStatusPedido;
  criadoEm: Date;
}
