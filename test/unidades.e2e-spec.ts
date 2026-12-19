import { randomUUID } from 'node:crypto';
import { RespostaErroDto } from '../src/shared/interfaces/erros/resposta-erro.dto';
import {
  UnidadeDto,
  UnidadesPaginadasDto,
} from '../src/unidades/interfaces/unidade.dto';
import { Cenario, UsuarioDeTeste } from './apoio/cenario';

const ID_INEXISTENTE = 2147483647;

describe('Unidades (e2e)', () => {
  let cenario: Cenario;
  let admin: UsuarioDeTeste;
  const cidade = `Cidade Teste ${randomUUID().slice(0, 8)}`;

  const dadosValidos = () => ({
    nome: 'Raízes do Nordeste - Teste',
    endereco: 'Rua de Teste, 10',
    cidade,
    uf: 'PE',
    horarioFuncionamento: 'Seg a Sex 8h-18h',
  });

  async function criarUnidade(): Promise<UnidadeDto> {
    const resposta = await cenario
      .http()
      .post('/unidades')
      .auth(admin.token, { type: 'bearer' })
      .send(dadosValidos())
      .expect(201);
    const unidade = resposta.body as UnidadeDto;
    cenario.registrarUnidade(unidade.id);

    return unidade;
  }

  beforeAll(async () => {
    cenario = await Cenario.iniciar();
    admin = await cenario.criarAdmin();
  });

  afterAll(() => cenario.encerrar());

  it('POST /unidades cria a unidade FECHADA', async () => {
    const unidade = await criarUnidade();

    expect(unidade).toMatchObject({ ...dadosValidos(), situacao: 'FECHADA' });
  });

  it('POST /unidades responde 422 com os detalhes do campo inválido', async () => {
    const resposta = await cenario
      .http()
      .post('/unidades')
      .auth(admin.token, { type: 'bearer' })
      .send({ ...dadosValidos(), uf: 'XX' })
      .expect(422);

    expect(resposta.body).toMatchObject({
      error: 'VALIDATION_ERROR',
      message: 'Invalid request data.',
      details: [
        { field: 'uf', issue: 'uf deve ser a sigla de um estado brasileiro' },
      ],
    });
  });

  it('GET /unidades/:id consulta uma unidade existente', async () => {
    const criada = await criarUnidade();

    const resposta = await cenario
      .http()
      .get(`/unidades/${criada.id}`)
      .expect(200);

    expect(resposta.body).toEqual(criada);
  });

  it('GET /unidades/:id responde 404 UNIDADE_NAO_ENCONTRADA', async () => {
    const resposta = await cenario
      .http()
      .get(`/unidades/${ID_INEXISTENTE}`)
      .expect(404);

    expect(resposta.body).toMatchObject({
      error: 'UNIDADE_NAO_ENCONTRADA',
      message: `Unidade ${ID_INEXISTENTE} não encontrada.`,
    });
  });

  it('GET /unidades filtra por cidade e situação, com paginação', async () => {
    await criarUnidade();
    const aberta = await criarUnidade();
    await cenario
      .http()
      .patch(`/unidades/${aberta.id}/situacao`)
      .auth(admin.token, { type: 'bearer' })
      .send({ situacao: 'ABERTA' })
      .expect(200);

    const resposta = await cenario
      .http()
      .get('/unidades')
      .query({ cidade, situacao: 'ABERTA' })
      .expect(200);

    const pagina = resposta.body as UnidadesPaginadasDto;
    expect(pagina).toMatchObject({ pagina: 1, limite: 20, total: 1 });
    expect(pagina.itens[0].id).toBe(aberta.id);
  });

  it('PUT /unidades/:id substitui os dados cadastrais', async () => {
    const criada = await criarUnidade();

    const resposta = await cenario
      .http()
      .put(`/unidades/${criada.id}`)
      .auth(admin.token, { type: 'bearer' })
      .send({ ...dadosValidos(), nome: 'Raízes do Nordeste - Alterada' })
      .expect(200);

    expect((resposta.body as UnidadeDto).nome).toBe(
      'Raízes do Nordeste - Alterada',
    );
  });

  describe('permissões', () => {
    let propria: UnidadeDto;
    let outra: UnidadeDto;
    let gerente: UsuarioDeTeste;

    beforeAll(async () => {
      propria = await criarUnidade();
      outra = await criarUnidade();
      gerente = await cenario.criarFuncionario(
        admin.token,
        'GERENTE',
        propria.id,
      );
    });

    it('responde 401 ao cadastrar sem token', async () => {
      const resposta = await cenario
        .http()
        .post('/unidades')
        .send(dadosValidos())
        .expect(401);

      expect((resposta.body as RespostaErroDto).error).toBe('UNAUTHORIZED');
    });

    it('responde 403 FORBIDDEN ao GERENTE que tenta cadastrar unidade', async () => {
      const resposta = await cenario
        .http()
        .post('/unidades')
        .auth(gerente.token, { type: 'bearer' })
        .send(dadosValidos())
        .expect(403);

      expect((resposta.body as RespostaErroDto).error).toBe('FORBIDDEN');
    });

    it('GERENTE abre a própria unidade', async () => {
      const resposta = await cenario
        .http()
        .patch(`/unidades/${propria.id}/situacao`)
        .auth(gerente.token, { type: 'bearer' })
        .send({ situacao: 'ABERTA' })
        .expect(200);

      expect((resposta.body as UnidadeDto).situacao).toBe('ABERTA');
    });

    it('responde 403 ACESSO_NEGADO ao GERENTE em outra unidade (RN12)', async () => {
      const resposta = await cenario
        .http()
        .patch(`/unidades/${outra.id}/situacao`)
        .auth(gerente.token, { type: 'bearer' })
        .send({ situacao: 'ABERTA' })
        .expect(403);

      expect(resposta.body).toMatchObject({
        error: 'ACESSO_NEGADO',
        message: 'Acesso permitido apenas aos dados da própria unidade.',
      });
    });
  });
});
