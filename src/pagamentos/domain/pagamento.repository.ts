import { Pagamento } from './pagamento';

export abstract class PagamentoRepository {
  abstract buscarPorId(id: number): Promise<Pagamento | null>;

  abstract buscarUltimoDoPedido(pedidoId: number): Promise<Pagamento | null>;

  abstract salvar(pagamento: Pagamento): Promise<Pagamento>;
}
