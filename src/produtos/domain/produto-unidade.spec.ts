import { ItemCardapio } from './item-cardapio';
import { ProdutoUnidade } from './produto-unidade';

describe('ProdutoUnidade', () => {
  it('nasce inativo na unidade e com saldo zero', () => {
    const produtoUnidade = ProdutoUnidade.criar(1, 2);

    expect(produtoUnidade).toMatchObject({
      unidadeId: 1,
      produtoId: 2,
      ativo: false,
      saldo: 0,
    });
  });
});

describe('ItemCardapio', () => {
  const item = (saldo: number) =>
    new ItemCardapio({
      produtoId: 2,
      nome: 'Cocada',
      descricao: 'Cocada de coco queimado.',
      precoEmCentavos: 690,
      categoria: { id: 5, nome: 'Doces' },
      saldo,
    });

  it('fica disponível com saldo positivo', () => {
    expect(item(3).disponivel).toBe(true);
  });

  it('fica esgotado com saldo zero, sem expor o saldo', () => {
    const esgotado = item(0);

    expect(esgotado.disponivel).toBe(false);
    expect(esgotado).not.toHaveProperty('saldo');
  });
});
