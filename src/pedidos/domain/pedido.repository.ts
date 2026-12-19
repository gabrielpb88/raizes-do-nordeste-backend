import { MudancaDeStatus } from './mudanca-de-status';
import { Pedido } from './pedido';

export abstract class PedidoRepository {
  abstract salvar(pedido: Pedido): Promise<Pedido>;

  abstract registrarMudancaDeStatus(mudanca: MudancaDeStatus): Promise<void>;
}
