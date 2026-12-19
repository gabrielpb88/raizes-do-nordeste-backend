import { Categoria } from './categoria';
import { CategoriaInativa } from './categoria-inativa.error';

describe('Categoria', () => {
  it('categoria ativa recebe produtos', () => {
    expect(() =>
      Categoria.criar('Cuscuz').garantirQueRecebeProdutos(),
    ).not.toThrow();
  });

  it('categoria inativa não recebe produtos', () => {
    const juninos = Categoria.restaurar({
      id: 6,
      nome: 'Juninos',
      ativo: false,
    });

    expect(() => juninos.garantirQueRecebeProdutos()).toThrow(
      new CategoriaInativa('Juninos'),
    );
  });
});
