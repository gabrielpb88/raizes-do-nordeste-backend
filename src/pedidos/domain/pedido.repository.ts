import { Paginacao } from '../../shared/app/paginacao';
import { ResumoDeRegistros } from '../../shared/domain/resumo-de-registros';
import { MudancaDeStatus, MudancaDeStatusRegistrada } from './mudanca-de-status';
import { EnumCanalPedido, EnumStatusPedido, Pedido } from './pedido';

export interface FiltroPedidos {
  unidadeId?: number;
  clienteId?: number;
  canalPedido?: EnumCanalPedido;
  status?: readonly EnumStatusPedido[];
}

export const EnumOrdemPedidos = {
  MAIS_RECENTES: 'MAIS_RECENTES',
  MAIS_ANTIGOS: 'MAIS_ANTIGOS',
} as const;

export type EnumOrdemPedidos = (typeof EnumOrdemPedidos)[keyof typeof EnumOrdemPedidos];

export interface PaginaPedidos {
  itens: Pedido[];
  total: number;
}

export abstract class PedidoRepository {
  abstract buscarPorId(id: number): Promise<Pedido | null>;

  abstract buscarPorIdComBloqueio(id: number): Promise<Pedido | null>;

  abstract listar(filtro: FiltroPedidos, paginacao: Paginacao, ordem: EnumOrdemPedidos): Promise<PaginaPedidos>;

  abstract listarHistoricoDeStatus(pedidoId: number): Promise<MudancaDeStatusRegistrada[]>;

  abstract salvar(pedido: Pedido): Promise<Pedido>;

  abstract registrarMudancaDeStatus(mudanca: MudancaDeStatus): Promise<void>;

  abstract possuiPedidoEmAndamento(clienteId: number): Promise<boolean>;

  abstract resumirDoCliente(clienteId: number): Promise<ResumoDeRegistros>;
}
