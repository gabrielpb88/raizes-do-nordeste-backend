import { AcessoNegado } from '../../shared/domain/acesso-negado.error';
import { UsuarioAutenticado } from '../../shared/domain/usuario-autenticado';
import { BuscarUnidadeUseCase } from '../../unidades/app/buscar-unidade.use-case';
import { Unidade } from '../../unidades/domain/unidade';
import {
  PaginaUnidades,
  UnidadeRepository,
} from '../../unidades/domain/unidade.repository';
import { Categoria } from '../domain/categoria';
import { CategoriaInativa } from '../domain/categoria-inativa.error';
import {
  CategoriaRepository,
  PaginaCategorias,
} from '../domain/categoria.repository';
import { DadosCadastraisProduto, Produto } from '../domain/produto';
import { ProdutoUnidade } from '../domain/produto-unidade';
import {
  PaginaCardapio,
  ProdutoUnidadeRepository,
} from '../domain/produto-unidade.repository';
import {
  PaginaProdutos,
  ProdutoRepository,
} from '../domain/produto.repository';
import { AlterarAtivoProdutoNaUnidadeUseCase } from './alterar-ativo-produto-na-unidade.use-case';
import { BuscarCategoriaUseCase } from './buscar-categoria.use-case';
import { BuscarProdutoUseCase } from './buscar-produto.use-case';
import { CriarProdutoUseCase } from './criar-produto.use-case';
import { SubstituirProdutoUseCase } from './substituir-produto.use-case';

class CategoriaRepositoryEmMemoria extends CategoriaRepository {
  private readonly registros = new Map<number, Categoria>();
  private proximoId = 1;

  buscarPorId(id: number): Promise<Categoria | null> {
    return Promise.resolve(this.registros.get(id) ?? null);
  }

  listar(): Promise<PaginaCategorias> {
    return Promise.resolve({ itens: [], total: 0 });
  }

  salvar(categoria: Categoria): Promise<Categoria> {
    const salva = Categoria.restaurar({
      id: categoria.id ?? this.proximoId++,
      nome: categoria.nome,
      ativo: categoria.ativo,
    });
    this.registros.set(salva.id!, salva);

    return Promise.resolve(salva);
  }
}

class ProdutoRepositoryEmMemoria extends ProdutoRepository {
  readonly registros = new Map<number, Produto>();
  private proximoId = 1;

  buscarPorId(id: number): Promise<Produto | null> {
    return Promise.resolve(this.registros.get(id) ?? null);
  }

  listar(): Promise<PaginaProdutos> {
    return Promise.resolve({ itens: [], total: 0 });
  }

  salvar(produto: Produto): Promise<Produto> {
    const salvo = Produto.restaurar({
      id: produto.id ?? this.proximoId++,
      categoriaId: produto.categoriaId,
      nome: produto.nome,
      descricao: produto.descricao,
      precoEmCentavos: produto.precoEmCentavos,
      ativo: produto.ativo,
      criadoEm: produto.criadoEm ?? new Date(),
    });
    this.registros.set(salvo.id!, salvo);

    return Promise.resolve(salvo);
  }
}

class ProdutoUnidadeRepositoryEmMemoria extends ProdutoUnidadeRepository {
  readonly registros = new Map<string, ProdutoUnidade>();

  buscar(unidadeId: number, produtoId: number): Promise<ProdutoUnidade | null> {
    return Promise.resolve(
      this.registros.get(`${unidadeId}:${produtoId}`) ?? null,
    );
  }

  salvar(produtoUnidade: ProdutoUnidade): Promise<ProdutoUnidade> {
    this.registros.set(
      `${produtoUnidade.unidadeId}:${produtoUnidade.produtoId}`,
      produtoUnidade,
    );

    return Promise.resolve(produtoUnidade);
  }

  listarCardapio(): Promise<PaginaCardapio> {
    return Promise.resolve({ itens: [], total: 0 });
  }
}

class UnidadeRepositoryEmMemoria extends UnidadeRepository {
  readonly registros = new Map<number, Unidade>();

  buscarPorId(id: number): Promise<Unidade | null> {
    return Promise.resolve(this.registros.get(id) ?? null);
  }

  listar(): Promise<PaginaUnidades> {
    return Promise.resolve({ itens: [], total: 0 });
  }

  salvar(unidade: Unidade): Promise<Unidade> {
    return Promise.resolve(unidade);
  }
}

const UNIDADE_ID = 10;

const admin: UsuarioAutenticado = { id: 1, perfil: 'ADMIN', unidadeId: null };
const gerenteDeOutraUnidade: UsuarioAutenticado = {
  id: 3,
  perfil: 'GERENTE',
  unidadeId: 20,
};

describe('Casos de uso de produtos e cardápio', () => {
  let categorias: CategoriaRepositoryEmMemoria;
  let produtos: ProdutoRepositoryEmMemoria;
  let buscarCategoria: BuscarCategoriaUseCase;
  let buscarProduto: BuscarProdutoUseCase;
  let cuscuz: Categoria;
  let juninos: Categoria;

  const dadosProduto = (
    dados: Partial<DadosCadastraisProduto> = {},
  ): DadosCadastraisProduto => ({
    categoriaId: cuscuz.id!,
    nome: 'Cuscuz com queijo coalho',
    descricao: 'Cuscuz de milho com queijo coalho na chapa.',
    precoEmCentavos: 1490,
    ...dados,
  });

  beforeEach(async () => {
    categorias = new CategoriaRepositoryEmMemoria();
    produtos = new ProdutoRepositoryEmMemoria();
    buscarCategoria = new BuscarCategoriaUseCase(categorias);
    buscarProduto = new BuscarProdutoUseCase(produtos);

    cuscuz = await categorias.salvar(Categoria.criar('Cuscuz'));
    juninos = await categorias.salvar(
      Categoria.restaurar({ id: 99, nome: 'Juninos', ativo: false }),
    );
  });

  describe('produtos', () => {
    it('cria o produto ativo na rede, em categoria ativa', async () => {
      const produto = await new CriarProdutoUseCase(
        produtos,
        buscarCategoria,
      ).executar(dadosProduto());

      expect(produto).toMatchObject({ ...dadosProduto(), ativo: true });
    });

    it('recusa criar produto em categoria inativa, sem salvar', async () => {
      await expect(
        new CriarProdutoUseCase(produtos, buscarCategoria).executar(
          dadosProduto({ categoriaId: juninos.id! }),
        ),
      ).rejects.toThrow(CategoriaInativa);
      expect(produtos.registros.size).toBe(0);
    });

    it('recusa mover o produto para uma categoria inativa', async () => {
      const criado = await produtos.salvar(Produto.criar(dadosProduto()));

      await expect(
        new SubstituirProdutoUseCase(
          produtos,
          buscarProduto,
          buscarCategoria,
        ).executar(criado.id!, dadosProduto({ categoriaId: juninos.id! })),
      ).rejects.toThrow(new CategoriaInativa('Juninos'));
    });
  });

  describe('cardápio da unidade', () => {
    let produtosNaUnidade: ProdutoUnidadeRepositoryEmMemoria;
    let alterarNaUnidade: AlterarAtivoProdutoNaUnidadeUseCase;
    let produto: Produto;

    beforeEach(async () => {
      const unidades = new UnidadeRepositoryEmMemoria();
      unidades.registros.set(
        UNIDADE_ID,
        Unidade.restaurar({
          id: UNIDADE_ID,
          nome: 'Raízes do Nordeste - Boa Viagem',
          endereco: 'Av. Boa Viagem, 1000',
          cidade: 'Recife',
          uf: 'PE',
          horarioFuncionamento: 'Seg a Sáb 7h-20h',
          situacao: 'ABERTA',
          criadoEm: new Date(),
        }),
      );
      produtosNaUnidade = new ProdutoUnidadeRepositoryEmMemoria();
      alterarNaUnidade = new AlterarAtivoProdutoNaUnidadeUseCase(
        produtosNaUnidade,
        new BuscarUnidadeUseCase(unidades),
        buscarProduto,
      );
      produto = await produtos.salvar(Produto.criar(dadosProduto()));
    });

    it('ADMIN ativa o produto na unidade: o vínculo nasce com saldo zero', async () => {
      const resultado = await alterarNaUnidade.executar(
        admin,
        UNIDADE_ID,
        produto.id!,
        true,
      );

      expect(resultado).toMatchObject({
        unidadeId: UNIDADE_ID,
        produtoId: produto.id,
        ativo: true,
        saldo: 0,
      });
    });

    it('recusa o GERENTE de outra unidade (RN12)', async () => {
      await expect(
        alterarNaUnidade.executar(
          gerenteDeOutraUnidade,
          UNIDADE_ID,
          produto.id!,
          true,
        ),
      ).rejects.toThrow(AcessoNegado);
      expect(produtosNaUnidade.registros.size).toBe(0);
    });
  });
});
