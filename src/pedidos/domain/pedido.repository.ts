import { MudancaDeStatus } from './mudanca-de-status';
import { Pedido } from './pedido';

export abstract class PedidoRepository {
  abstract buscarPorId(id: number): Promise<Pedido | null>;

  abstract buscarPorIdComBloqueio(id: number): Promise<Pedido | null>;

  abstract salvar(pedido: Pedido): Promise<Pedido>;

  abstract registrarMudancaDeStatus(mudanca: MudancaDeStatus): Promise<void>;
}
