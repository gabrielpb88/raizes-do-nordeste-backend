import { PrecoInvalido } from './preco-invalido.error';
import { DadosCadastraisProduto, Produto } from './produto';

const cuscuz: DadosCadastraisProduto = {
  categoriaId: 1,
  nome: 'Cuscuz com queijo coalho',
  descricao: 'Cuscuz de milho com queijo coalho na chapa.',
  precoEmCentavos: 1490,
};

describe('Produto', () => {
  it('nasce ativo na rede', () => {
    const produto = Produto.criar(cuscuz);

    expect(produto).toMatchObject({ ...cuscuz, ativo: true });
  });

  it('recusa preço zero', () => {
    expect(() => Produto.criar({ ...cuscuz, precoEmCentavos: 0 })).toThrow(
      PrecoInvalido,
    );
  });
});
