import { CategoriaDto } from '../src/produtos/interfaces/categoria.dto';
import {
  ProdutoDto,
  ProdutosPaginadosDto,
} from '../src/produtos/interfaces/produto.dto';
import { RespostaErroDto } from '../src/shared/interfaces/erros/resposta-erro.dto';
import { Cenario, UsuarioDeTeste } from './apoio/cenario';

const ID_INEXISTENTE = 2147483647;

describe('Produtos (e2e)', () => {
  let cenario: Cenario;
  let admin: UsuarioDeTeste;
  let categoria: CategoriaDto;

  const dadosValidos = (dados: Record<string, unknown> = {}) => ({
    categoriaId: categoria.id,
    nome: 'Cuscuz de Teste',
    descricao: 'Cuscuz de milho criado pelos testes.',
    preco: 14.9,
    ...dados,
  });

  async function criarCategoriaInativa(): Promise<CategoriaDto> {
    const inativa = await cenario.criarCategoria(admin.token);
    await cenario
      .http()
      .patch(`/categorias/${inativa.id}/ativo`)
      .auth(admin.token, { type: 'bearer' })
      .send({ ativo: false })
      .expect(200);

    return { ...inativa, ativo: false };
  }

  async function alterarAtivo(id: number, ativo: boolean): Promise<ProdutoDto> {
    const resposta = await cenario
      .http()
      .patch(`/produtos/${id}/ativo`)
      .auth(admin.token, { type: 'bearer' })
      .send({ ativo })
      .expect(200);

    return resposta.body as ProdutoDto;
  }

  beforeAll(async () => {
    cenario = await Cenario.iniciar();
    admin = await cenario.criarAdmin();
    categoria = await cenario.criarCategoria(admin.token);
  });

  afterAll(() => cenario.encerrar());

  describe('POST /produtos', () => {
    it('cria o produto ativo na rede, com o preço em reais', async () => {
      const resposta = await cenario
        .http()
        .post('/produtos')
        .auth(admin.token, { type: 'bearer' })
        .send(dadosValidos())
        .expect(201);
      const produto = resposta.body as ProdutoDto;
      cenario.registrarProduto(produto.id);

      expect(produto).toMatchObject({ ...dadosValidos(), ativo: true });
    });

    it('responde 422 para preço zero', async () => {
      const resposta = await cenario
        .http()
        .post('/produtos')
        .auth(admin.token, { type: 'bearer' })
        .send(dadosValidos({ preco: 0 }))
        .expect(422);

      expect((resposta.body as RespostaErroDto).details).toEqual([
        { field: 'preco', issue: 'preco deve ser maior que zero' },
      ]);
    });

    it('responde 404 CATEGORIA_NAO_ENCONTRADA para categoria inexistente', async () => {
      const resposta = await cenario
        .http()
        .post('/produtos')
        .auth(admin.token, { type: 'bearer' })
        .send(dadosValidos({ categoriaId: ID_INEXISTENTE }))
        .expect(404);

      expect((resposta.body as RespostaErroDto).error).toBe(
        'CATEGORIA_NAO_ENCONTRADA',
      );
    });

    it('responde 409 CATEGORIA_INATIVA em categoria inativa', async () => {
      const inativa = await criarCategoriaInativa();

      const resposta = await cenario
        .http()
        .post('/produtos')
        .auth(admin.token, { type: 'bearer' })
        .send(dadosValidos({ categoriaId: inativa.id }))
        .expect(409);

      expect(resposta.body).toMatchObject({
        error: 'CATEGORIA_INATIVA',
        message: `A categoria ${inativa.nome} está inativa e não recebe produtos.`,
      });
    });
  });

  it('GET /produtos lista sem token, filtrando por categoria e ativo', async () => {
    const outraCategoria = await cenario.criarCategoria(admin.token);
    const cafe = await cenario.criarProduto(admin.token, outraCategoria.id, {
      nome: 'Café coado',
    });
    const cajuina = await cenario.criarProduto(admin.token, outraCategoria.id, {
      nome: 'Cajuína',
    });
    await alterarAtivo(cafe.id, false);

    const resposta = await cenario
      .http()
      .get(`/produtos?categoriaId=${outraCategoria.id}&ativo=true`)
      .expect(200);

    expect(resposta.body).toMatchObject({
      itens: [cajuina],
      pagina: 1,
      total: 1,
    } satisfies Partial<ProdutosPaginadosDto>);
  });

  it('GET /produtos/:id consulta um produto sem token', async () => {
    const criado = await cenario.criarProduto(admin.token, categoria.id);

    const resposta = await cenario
      .http()
      .get(`/produtos/${criado.id}`)
      .expect(200);

    expect(resposta.body).toEqual(criado);
  });

  it('GET /produtos/:id responde 404 PRODUTO_NAO_ENCONTRADO', async () => {
    const resposta = await cenario
      .http()
      .get(`/produtos/${ID_INEXISTENTE}`)
      .expect(404);

    expect(resposta.body).toMatchObject({
      error: 'PRODUTO_NAO_ENCONTRADO',
      message: `Produto ${ID_INEXISTENTE} não encontrado.`,
    });
  });

  describe('PUT /produtos/:id', () => {
    it('substitui os dados cadastrais', async () => {
      const criado = await cenario.criarProduto(admin.token, categoria.id);

      const resposta = await cenario
        .http()
        .put(`/produtos/${criado.id}`)
        .auth(admin.token, { type: 'bearer' })
        .send(dadosValidos({ nome: 'Baião de dois', preco: 32.9 }))
        .expect(200);

      expect(resposta.body).toMatchObject({
        id: criado.id,
        nome: 'Baião de dois',
        preco: 32.9,
      });
    });

    it('responde 409 CATEGORIA_INATIVA ao mover para categoria inativa', async () => {
      const criado = await cenario.criarProduto(admin.token, categoria.id);
      const inativa = await criarCategoriaInativa();

      const resposta = await cenario
        .http()
        .put(`/produtos/${criado.id}`)
        .auth(admin.token, { type: 'bearer' })
        .send(dadosValidos({ categoriaId: inativa.id }))
        .expect(409);

      expect((resposta.body as RespostaErroDto).error).toBe(
        'CATEGORIA_INATIVA',
      );
    });
  });

  it('PATCH /produtos/:id/ativo inativa o produto na rede', async () => {
    const criado = await cenario.criarProduto(admin.token, categoria.id);

    expect((await alterarAtivo(criado.id, false)).ativo).toBe(false);
  });

  it('responde 401 ao cadastrar sem token', async () => {
    const resposta = await cenario
      .http()
      .post('/produtos')
      .send(dadosValidos())
      .expect(401);

    expect((resposta.body as RespostaErroDto).error).toBe('UNAUTHORIZED');
  });

  it('responde 403 FORBIDDEN ao CLIENTE que tenta cadastrar', async () => {
    const cliente = await cenario.criarCliente();

    const resposta = await cenario
      .http()
      .post('/produtos')
      .auth(cliente.token, { type: 'bearer' })
      .send(dadosValidos())
      .expect(403);

    expect((resposta.body as RespostaErroDto).error).toBe('FORBIDDEN');
  });
});
