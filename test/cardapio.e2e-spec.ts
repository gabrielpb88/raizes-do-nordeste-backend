import { CategoriaDto } from '../src/produtos/interfaces/categoria.dto';
import { CardapioPaginadoDto } from '../src/produtos/interfaces/item-cardapio.dto';
import { ProdutoDto } from '../src/produtos/interfaces/produto.dto';
import { ProdutoNaUnidadeDto } from '../src/produtos/interfaces/produto-na-unidade.dto';
import { RespostaErroDto } from '../src/shared/interfaces/erros/resposta-erro.dto';
import { UnidadeDto } from '../src/unidades/interfaces/unidade.dto';
import { Cenario, UsuarioDeTeste } from './apoio/cenario';

const ID_INEXISTENTE = 2147483647;

describe('Cardápio por unidade (e2e)', () => {
  let cenario: Cenario;
  let admin: UsuarioDeTeste;
  let unidade: UnidadeDto;
  let outraUnidade: UnidadeDto;
  let gerente: UsuarioDeTeste;
  let categoria: CategoriaDto;

  async function alterarNaUnidade(
    token: string,
    unidadeId: number,
    produtoId: number,
    ativo: boolean,
  ): Promise<ProdutoNaUnidadeDto> {
    const resposta = await cenario
      .http()
      .patch(`/unidades/${unidadeId}/produtos/${produtoId}/ativo`)
      .auth(token, { type: 'bearer' })
      .send({ ativo })
      .expect(200);

    return resposta.body as ProdutoNaUnidadeDto;
  }

  async function consultarCardapio(
    unidadeId: number,
    consulta = 'limit=100',
  ): Promise<CardapioPaginadoDto> {
    const resposta = await cenario
      .http()
      .get(`/unidades/${unidadeId}/cardapio?${consulta}`)
      .expect(200);

    return resposta.body as CardapioPaginadoDto;
  }

  async function alterarAtivoNaRede(
    recurso: 'produtos' | 'categorias',
    id: number,
    ativo: boolean,
  ): Promise<void> {
    await cenario
      .http()
      .patch(`/${recurso}/${id}/ativo`)
      .auth(admin.token, { type: 'bearer' })
      .send({ ativo })
      .expect(200);
  }

  async function definirSaldo(
    unidadeId: number,
    produtoId: number,
    saldo: number,
  ): Promise<void> {
    await cenario.prisma.client.produtoUnidade.update({
      where: { unidadeId_produtoId: { unidadeId, produtoId } },
      data: { saldo },
    });
  }

  beforeAll(async () => {
    cenario = await Cenario.iniciar();
    admin = await cenario.criarAdmin();
    unidade = await cenario.criarUnidade(admin.token);
    outraUnidade = await cenario.criarUnidade(admin.token);
    gerente = await cenario.criarFuncionario(
      admin.token,
      'GERENTE',
      unidade.id,
    );
    categoria = await cenario.criarCategoria(admin.token);
  });

  afterAll(() => cenario.encerrar());

  describe('PATCH /unidades/:unidadeId/produtos/:produtoId/ativo', () => {
    let produto: ProdutoDto;

    beforeAll(async () => {
      produto = await cenario.criarProduto(admin.token, categoria.id);
    });

    it('ADMIN ativa o produto: o vínculo nasce com saldo zero', async () => {
      const vinculo = await alterarNaUnidade(
        admin.token,
        outraUnidade.id,
        produto.id,
        true,
      );

      expect(vinculo).toEqual({
        unidadeId: outraUnidade.id,
        produtoId: produto.id,
        ativo: true,
        saldo: 0,
        atualizadoEm: expect.any(String) as string,
      });
    });

    it('GERENTE desativa o produto na própria unidade, preservando o saldo', async () => {
      await alterarNaUnidade(gerente.token, unidade.id, produto.id, true);
      await definirSaldo(unidade.id, produto.id, 7);

      const desativado = await alterarNaUnidade(
        gerente.token,
        unidade.id,
        produto.id,
        false,
      );

      expect(desativado).toMatchObject({ ativo: false, saldo: 7 });
    });

    it('responde 403 ACESSO_NEGADO ao GERENTE em outra unidade (RN12)', async () => {
      const resposta = await cenario
        .http()
        .patch(`/unidades/${outraUnidade.id}/produtos/${produto.id}/ativo`)
        .auth(gerente.token, { type: 'bearer' })
        .send({ ativo: false })
        .expect(403);

      expect(resposta.body).toMatchObject({
        error: 'ACESSO_NEGADO',
        message: 'Acesso permitido apenas aos dados da própria unidade.',
      });
    });

    it('responde 404 PRODUTO_NAO_ENCONTRADO para produto inexistente', async () => {
      const resposta = await cenario
        .http()
        .patch(`/unidades/${unidade.id}/produtos/${ID_INEXISTENTE}/ativo`)
        .auth(admin.token, { type: 'bearer' })
        .send({ ativo: true })
        .expect(404);

      expect((resposta.body as RespostaErroDto).error).toBe(
        'PRODUTO_NAO_ENCONTRADO',
      );
    });
  });

  describe('GET /unidades/:unidadeId/cardapio', () => {
    it('mostra só o produto ativo na rede, de categoria ativa e ativo na unidade (RN03)', async () => {
      const loja = await cenario.criarUnidade(admin.token);
      const categoriaQueSeraInativada = await cenario.criarCategoria(
        admin.token,
      );
      const vendido = await cenario.criarProduto(admin.token, categoria.id, {
        nome: 'Vendido',
      });
      const inativoNaRede = await cenario.criarProduto(
        admin.token,
        categoria.id,
        { nome: 'Inativo na rede' },
      );
      const deCategoriaInativa = await cenario.criarProduto(
        admin.token,
        categoriaQueSeraInativada.id,
        { nome: 'De categoria inativa' },
      );
      const inativoNaUnidade = await cenario.criarProduto(
        admin.token,
        categoria.id,
        { nome: 'Inativo na unidade' },
      );
      await cenario.criarProduto(admin.token, categoria.id, {
        nome: 'Sem vínculo',
      });

      for (const produto of [vendido, inativoNaRede, deCategoriaInativa]) {
        await alterarNaUnidade(admin.token, loja.id, produto.id, true);
      }
      await alterarNaUnidade(admin.token, loja.id, inativoNaUnidade.id, false);
      await alterarAtivoNaRede('produtos', inativoNaRede.id, false);
      await alterarAtivoNaRede(
        'categorias',
        categoriaQueSeraInativada.id,
        false,
      );

      const cardapio = await consultarCardapio(loja.id);

      expect(cardapio.itens.map((item) => item.nome)).toEqual(['Vendido']);
      expect(cardapio.total).toBe(1);
    });

    it('mostra o item esgotado com disponivel false, sem expor o saldo', async () => {
      const loja = await cenario.criarUnidade(admin.token);
      const cocada = await cenario.criarProduto(admin.token, categoria.id, {
        nome: 'Cocada',
        descricao: 'Cocada de coco queimado.',
        preco: 6.9,
      });
      await alterarNaUnidade(admin.token, loja.id, cocada.id, true);

      const esgotado = await consultarCardapio(loja.id);
      await definirSaldo(loja.id, cocada.id, 3);
      const disponivel = await consultarCardapio(loja.id);

      expect(esgotado.itens).toEqual([
        {
          produtoId: cocada.id,
          nome: 'Cocada',
          descricao: 'Cocada de coco queimado.',
          preco: 6.9,
          categoria: { id: categoria.id, nome: categoria.nome },
          disponivel: false,
        },
      ]);
      expect(disponivel.itens[0].disponivel).toBe(true);
    });

    it('responde 404 UNIDADE_NAO_ENCONTRADA para unidade inexistente', async () => {
      const resposta = await cenario
        .http()
        .get(`/unidades/${ID_INEXISTENTE}/cardapio`)
        .expect(404);

      expect(resposta.body).toMatchObject({
        error: 'UNIDADE_NAO_ENCONTRADA',
        message: `Unidade ${ID_INEXISTENTE} não encontrada.`,
      });
    });
  });
});
