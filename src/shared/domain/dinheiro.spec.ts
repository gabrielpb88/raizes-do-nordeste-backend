import { reaisParaCentavos, centavosParaReais } from './dinheiro';

const conversoes = [
  { reais: 14.9, centavos: 1490 },
  { reais: 0.29, centavos: 29 },
  { reais: 32, centavos: 3200 },
];

describe('dinheiro', () => {
  for (const { reais, centavos } of conversoes) {
    it(`converte R$ ${reais} para ${centavos} centavos sem erro de arredondamento`, () => {
      expect(reaisParaCentavos(reais)).toBe(centavos);
    });
  }

  it('converte centavos para reais', () => {
    expect(centavosParaReais(1490)).toBe(14.9);
    expect(centavosParaReais(29)).toBe(0.29);
  });
});
