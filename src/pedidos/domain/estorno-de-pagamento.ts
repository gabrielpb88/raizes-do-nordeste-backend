export abstract class EstornoDePagamento {
  abstract estornarPagamentoDoPedido(pedidoId: number): Promise<number | null>;
}
