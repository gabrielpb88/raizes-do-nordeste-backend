import { calcularDeslocamento, montarResultadoPaginado } from './paginacao';

describe('paginacao', () => {
  it('calcula o deslocamento a partir da página e do limite', () => {
    expect(calcularDeslocamento({ pagina: 1, limite: 20 })).toBe(0);
    expect(calcularDeslocamento({ pagina: 3, limite: 20 })).toBe(40);
  });

  it('monta o resultado com o total de páginas arredondado para cima', () => {
    const resultado = montarResultadoPaginado(['a', 'b'], 57, {
      pagina: 3,
      limite: 20,
    });

    expect(resultado).toEqual({
      itens: ['a', 'b'],
      pagina: 3,
      limite: 20,
      total: 57,
      totalPaginas: 3,
    });
  });

  it('devolve zero páginas quando não há registros', () => {
    expect(
      montarResultadoPaginado([], 0, { pagina: 1, limite: 20 }).totalPaginas,
    ).toBe(0);
  });
});
