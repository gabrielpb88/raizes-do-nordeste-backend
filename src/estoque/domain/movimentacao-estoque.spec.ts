import { MovimentacaoEstoque } from './movimentacao-estoque';
import { QuantidadeInvalida } from './quantidade-invalida.error';

const entrada = {
  unidadeId: 1,
  produtoId: 2,
  tipo: 'ENTRADA' as const,
  quantidade: 20,
  usuarioId: 3,
  pedidoId: null,
};

describe('MovimentacaoEstoque', () => {
  it('entrada aumenta o saldo e saída diminui', () => {
    expect(MovimentacaoEstoque.criar(entrada).aumentaOSaldo()).toBe(true);
    expect(MovimentacaoEstoque.criar({ ...entrada, tipo: 'SAIDA' }).aumentaOSaldo()).toBe(false);
  });

  it('recusa quantidade zero', () => {
    expect(() => MovimentacaoEstoque.criar({ ...entrada, quantidade: 0 })).toThrow(QuantidadeInvalida);
  });
});
