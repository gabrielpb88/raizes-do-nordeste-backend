import { Paginacao } from '../../shared/app/paginacao';
import { MudancaDeStatus, MudancaDeStatusRegistrada } from './mudanca-de-status';
import { CanalPedido, Pedido, StatusPedido } from './pedido';

export interface FiltroPedidos {
  unidadeId?: number;
  clienteId?: number;
  canalPedido?: CanalPedido;
  status?: readonly StatusPedido[];
}

export type OrdemPedidos = 'MAIS_RECENTES' | 'MAIS_ANTIGOS';

export interface PaginaPedidos {
  itens: Pedido[];
  total: number;
}

export abstract class PedidoRepository {
  abstract buscarPorId(id: number): Promise<Pedido | null>;

  abstract buscarPorIdComBloqueio(id: number): Promise<Pedido | null>;

  abstract listar(filtro: FiltroPedidos, paginacao: Paginacao, ordem: OrdemPedidos): Promise<PaginaPedidos>;

  abstract listarHistoricoDeStatus(pedidoId: number): Promise<MudancaDeStatusRegistrada[]>;

  abstract salvar(pedido: Pedido): Promise<Pedido>;

  abstract registrarMudancaDeStatus(mudanca: MudancaDeStatus): Promise<void>;
}
