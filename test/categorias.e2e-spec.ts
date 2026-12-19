import { randomUUID } from 'node:crypto';
import {
  CategoriaDto,
  CategoriasPaginadasDto,
} from '../src/produtos/interfaces/categoria.dto';
import { RespostaErroDto } from '../src/shared/interfaces/erros/resposta-erro.dto';
import { Cenario, UsuarioDeTeste } from './apoio/cenario';

const ID_INEXISTENTE = 2147483647;

describe('Categorias (e2e)', () => {
  let cenario: Cenario;
  let admin: UsuarioDeTeste;

  beforeAll(async () => {
    cenario = await Cenario.iniciar();
    admin = await cenario.criarAdmin();
  });

  afterAll(() => cenario.encerrar());

  async function alterarAtivo(
    id: number,
    ativo: boolean,
  ): Promise<CategoriaDto> {
    const resposta = await cenario
      .http()
      .patch(`/categorias/${id}/ativo`)
      .auth(admin.token, { type: 'bearer' })
      .send({ ativo })
      .expect(200);

    return resposta.body as CategoriaDto;
  }

  it('POST /categorias cria a categoria ativa', async () => {
    const nome = `Categoria ${randomUUID()}`;

    const resposta = await cenario
      .http()
      .post('/categorias')
      .auth(admin.token, { type: 'bearer' })
      .send({ nome })
      .expect(201);
    const categoria = resposta.body as CategoriaDto;
    cenario.registrarCategoria(categoria.id);

    expect(categoria).toMatchObject({ nome, ativo: true });
  });

  it('POST /categorias responde 409 CATEGORIA_JA_CADASTRADA para nome repetido', async () => {
    const existente = await cenario.criarCategoria(admin.token);

    const resposta = await cenario
      .http()
      .post('/categorias')
      .auth(admin.token, { type: 'bearer' })
      .send({ nome: existente.nome })
      .expect(409);

    expect(resposta.body).toMatchObject({
      error: 'CATEGORIA_JA_CADASTRADA',
      message: 'Já existe uma categoria com esse nome.',
    });
  });

  it('POST /categorias responde 422 sem nome', async () => {
    const resposta = await cenario
      .http()
      .post('/categorias')
      .auth(admin.token, { type: 'bearer' })
      .send({})
      .expect(422);

    expect(resposta.body).toMatchObject({
      error: 'VALIDATION_ERROR',
      details: [{ field: 'nome', issue: 'nome é obrigatório' }],
    });
  });

  it('GET /categorias lista sem token, filtrando por ativo', async () => {
    const ativa = await cenario.criarCategoria(admin.token);
    const inativa = await cenario.criarCategoria(admin.token);
    await alterarAtivo(inativa.id, false);

    const resposta = await cenario
      .http()
      .get('/categorias?ativo=false&limit=100')
      .expect(200);
    const ids = (resposta.body as CategoriasPaginadasDto).itens.map(
      (categoria) => categoria.id,
    );

    expect(ids).toContain(inativa.id);
    expect(ids).not.toContain(ativa.id);
  });

  it('GET /categorias/:id consulta uma categoria sem token', async () => {
    const criada = await cenario.criarCategoria(admin.token);

    const resposta = await cenario
      .http()
      .get(`/categorias/${criada.id}`)
      .expect(200);

    expect(resposta.body).toEqual(criada);
  });

  it('GET /categorias/:id responde 404 CATEGORIA_NAO_ENCONTRADA', async () => {
    const resposta = await cenario
      .http()
      .get(`/categorias/${ID_INEXISTENTE}`)
      .expect(404);

    expect(resposta.body).toMatchObject({
      error: 'CATEGORIA_NAO_ENCONTRADA',
      message: `Categoria ${ID_INEXISTENTE} não encontrada.`,
    });
  });

  it('PUT /categorias/:id renomeia a categoria', async () => {
    const criada = await cenario.criarCategoria(admin.token);
    const novoNome = `Renomeada ${randomUUID()}`;

    const resposta = await cenario
      .http()
      .put(`/categorias/${criada.id}`)
      .auth(admin.token, { type: 'bearer' })
      .send({ nome: novoNome })
      .expect(200);

    expect(resposta.body).toEqual({ ...criada, nome: novoNome });
  });

  it('PATCH /categorias/:id/ativo inativa a categoria', async () => {
    const criada = await cenario.criarCategoria(admin.token);

    expect((await alterarAtivo(criada.id, false)).ativo).toBe(false);
  });

  it('responde 401 ao cadastrar sem token', async () => {
    const resposta = await cenario
      .http()
      .post('/categorias')
      .send({ nome: 'Sem token' })
      .expect(401);

    expect((resposta.body as RespostaErroDto).error).toBe('UNAUTHORIZED');
  });

  it('responde 403 FORBIDDEN ao CLIENTE que tenta cadastrar', async () => {
    const cliente = await cenario.criarCliente();

    const resposta = await cenario
      .http()
      .post('/categorias')
      .auth(cliente.token, { type: 'bearer' })
      .send({ nome: 'Do cliente' })
      .expect(403);

    expect((resposta.body as RespostaErroDto).error).toBe('FORBIDDEN');
  });
});
