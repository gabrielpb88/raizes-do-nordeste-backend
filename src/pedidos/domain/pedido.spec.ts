import { ItemPedido } from './item-pedido';
import { DadosNovoPedido, Pedido } from './pedido';
import { PedidoNaoAguardaPagamento } from './pedido-nao-aguarda-pagamento.error';
import { TransicaoDeStatusInvalida } from './transicao-de-status-invalida.error';

function item(produtoId: number, quantidade: number, precoUnitarioEmCentavos = 1000): ItemPedido {
  return ItemPedido.criar({ produtoId, nome: `Produto ${produtoId}`, quantidade, precoUnitarioEmCentavos });
}

const pedidoNoApp: DadosNovoPedido = {
  unidadeId: 1,
  canalPedido: 'APP',
  clienteId: 5,
  registradoPorId: 5,
  itens: [item(1, 1, 1490), item(2, 1, 750), item(1, 2, 1490)],
};

describe('Pedido', () => {
  it('nasce aguardando pagamento, soma itens repetidos e calcula o total', () => {
    const pedido = Pedido.criar(pedidoNoApp);

    expect(pedido.status).toBe('AGUARDANDO_PAGAMENTO');
    expect(pedido.itens.map((i) => [i.produtoId, i.quantidade])).toEqual([
      [1, 3],
      [2, 1],
    ]);
    expect(pedido.subtotalEmCentavos).toBe(5220);
    expect(pedido.descontoEmCentavos).toBe(0);
    expect(pedido.totalEmCentavos).toBe(5220);
  });

  it('só recebe a aprovação do pagamento enquanto está aguardando pagamento', () => {
    const pedido = Pedido.criar(pedidoNoApp);
    pedido.aprovarPagamento();

    expect(pedido.status).toBe('PAGAMENTO_APROVADO');
    expect(() => pedido.aprovarPagamento()).toThrow(PedidoNaoAguardaPagamento);
  });

  it('avança um passo por vez de PAGAMENTO_APROVADO até ENTREGUE', () => {
    const pedido = Pedido.criar(pedidoNoApp);
    pedido.aprovarPagamento();

    pedido.avancarPara('EM_PREPARO');
    pedido.avancarPara('PRONTO');
    pedido.avancarPara('ENTREGUE');

    expect(pedido.status).toBe('ENTREGUE');
  });

  it('recusa transições fora da ordem', () => {
    const aguardando = Pedido.criar(pedidoNoApp);
    expect(() => aguardando.avancarPara('EM_PREPARO')).toThrow(TransicaoDeStatusInvalida);

    const aprovado = Pedido.criar(pedidoNoApp);
    aprovado.aprovarPagamento();
    expect(() => aprovado.avancarPara('PRONTO')).toThrow(TransicaoDeStatusInvalida);

    aprovado.avancarPara('EM_PREPARO');
    expect(() => aprovado.avancarPara('EM_PREPARO')).toThrow(TransicaoDeStatusInvalida);
    expect(aprovado.status).toBe('EM_PREPARO');
  });
});
