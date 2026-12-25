import { StatusPedido } from './pedido';

export interface MudancaDeStatus {
  pedidoId: number;
  statusAnterior: StatusPedido | null;
  statusNovo: StatusPedido;
  usuarioId: number | null;
}

export interface MudancaDeStatusRegistrada {
  statusAnterior: StatusPedido | null;
  statusNovo: StatusPedido;
  criadoEm: Date;
}
