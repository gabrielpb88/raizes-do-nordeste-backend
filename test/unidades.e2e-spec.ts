import { OpenAPIObject } from '@nestjs/swagger';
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
    nome: '  Raízes do Nordeste - Teste  ',
    endereco: 'Rua de Teste, 10',
    cidade,
    uf: 'pe',
    horarioFuncionamento: 'Seg a Sex 8h-18h',
  });

  async function criarUnidade(
    dados: Record<string, unknown> = dadosValidos(),
  ): Promise<UnidadeDto> {
    const resposta = await cenario
      .http()
      .post('/unidades')
      .auth(admin.token, { type: 'bearer' })
      .send(dados)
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

  describe('POST /unidades', () => {
    it('cria a unidade FECHADA, normaliza os campos e ignora campos extras', async () => {
      const unidade = await criarUnidade({
        ...dadosValidos(),
        situacao: 'ABERTA',
        id: 999,
      });

      expect(unidade).toEqual({
        id: expect.any(Number) as number,
        nome: 'Raízes do Nordeste - Teste',
        endereco: 'Rua de Teste, 10',
        cidade,
        uf: 'PE',
        horarioFuncionamento: 'Seg a Sex 8h-18h',
        situacao: 'FECHADA',
        criadoEm: expect.any(String) as string,
      });
      expect(unidade.id).not.toBe(999);
      expect(new Date(unidade.criadoEm).toISOString()).toBe(unidade.criadoEm);
    });

    it('recusa dados inválidos com 422 e os detalhes de cada campo', async () => {
      const resposta = await cenario
        .http()
        .post('/unidades')
        .auth(admin.token, { type: 'bearer' })
        .send({ nome: '   ', endereco: 'a'.repeat(201), cidade: 10, uf: 'XX' })
        .expect(422);
      const corpo = resposta.body as RespostaErroDto;

      expect(corpo.error).toBe('VALIDATION_ERROR');
      expect(corpo.message).toBe('Invalid request data.');
      expect(corpo.path).toBe('/unidades');
      expect(corpo.details).toEqual([
        { field: 'nome', issue: 'nome é obrigatório' },
        {
          field: 'endereco',
          issue: 'endereco deve ter no máximo 200 caracteres',
        },
        { field: 'cidade', issue: 'cidade deve ser um texto' },
        { field: 'uf', issue: 'uf deve ser a sigla de um estado brasileiro' },
        {
          field: 'horarioFuncionamento',
          issue: 'horarioFuncionamento é obrigatório',
        },
      ]);
    });
  });

  describe('GET /unidades/:id', () => {
    it('consulta uma unidade existente', async () => {
      const criada = await criarUnidade();

      const resposta = await cenario
        .http()
        .get(`/unidades/${criada.id}`)
        .expect(200);

      expect(resposta.body).toEqual(criada);
    });

    it('responde 404 UNIDADE_NAO_ENCONTRADA para id inexistente', async () => {
      const resposta = await cenario
        .http()
        .get(`/unidades/${ID_INEXISTENTE}`)
        .expect(404);
      const corpo = resposta.body as RespostaErroDto;

      expect(corpo.error).toBe('UNIDADE_NAO_ENCONTRADA');
      expect(corpo.message).toBe(`Unidade ${ID_INEXISTENTE} não encontrada.`);
    });

    it('responde 422 para id inválido', async () => {
      const resposta = await cenario.http().get('/unidades/abc').expect(422);
      const corpo = resposta.body as RespostaErroDto;

      expect(corpo.error).toBe('VALIDATION_ERROR');
      expect(corpo.details).toEqual([
        { field: 'id', issue: 'id deve ser um número inteiro positivo' },
      ]);
    });
  });

  describe('GET /unidades', () => {
    it('filtra por cidade sem diferenciar maiúsculas e por situação, com paginação', async () => {
      const primeira = await criarUnidade();
      const segunda = await criarUnidade();
      await cenario
        .http()
        .patch(`/unidades/${segunda.id}/situacao`)
        .auth(admin.token, { type: 'bearer' })
        .send({ situacao: 'ABERTA' })
        .expect(200);

      const todas = await cenario
        .http()
        .get('/unidades')
        .query({ cidade: cidade.toUpperCase(), limit: 100 })
        .expect(200);
      const paginaTodas = todas.body as UnidadesPaginadasDto;
      expect(paginaTodas.itens.map((unidade) => unidade.id)).toEqual(
        expect.arrayContaining([primeira.id, segunda.id]),
      );
      expect(
        paginaTodas.itens.every((unidade) => unidade.cidade === cidade),
      ).toBe(true);

      const abertas = await cenario
        .http()
        .get('/unidades')
        .query({ cidade, situacao: 'ABERTA' })
        .expect(200);
      expect(abertas.body).toEqual({
        itens: [
          expect.objectContaining({ id: segunda.id, situacao: 'ABERTA' }),
        ],
        pagina: 1,
        limite: 20,
        total: 1,
        totalPaginas: 1,
      });

      const primeiraPagina = await cenario
        .http()
        .get('/unidades')
        .query({ cidade, page: 1, limit: 1 })
        .expect(200);
      const pagina = primeiraPagina.body as UnidadesPaginadasDto;
      expect(pagina.itens).toHaveLength(1);
      expect(pagina.limite).toBe(1);
      expect(pagina.totalPaginas).toBe(pagina.total);
    });

    it('responde 422 para situação inválida no filtro', async () => {
      const resposta = await cenario
        .http()
        .get('/unidades')
        .query({ situacao: 'FUNCIONANDO' })
        .expect(422);
      const corpo = resposta.body as RespostaErroDto;

      expect(corpo.details).toEqual([
        { field: 'situacao', issue: 'situacao deve ser ABERTA ou FECHADA' },
      ]);
    });
  });

  describe('PUT /unidades/:id', () => {
    it('substitui os dados cadastrais sem alterar a situação', async () => {
      const criada = await criarUnidade();
      await cenario
        .http()
        .patch(`/unidades/${criada.id}/situacao`)
        .auth(admin.token, { type: 'bearer' })
        .send({ situacao: 'ABERTA' })
        .expect(200);

      const resposta = await cenario
        .http()
        .put(`/unidades/${criada.id}`)
        .auth(admin.token, { type: 'bearer' })
        .send({
          nome: 'Raízes do Nordeste - Teste Alterada',
          endereco: 'Av. Alterada, 20',
          cidade,
          uf: 'CE',
          horarioFuncionamento: 'Todos os dias 7h-22h',
          situacao: 'FECHADA',
        })
        .expect(200);

      expect(resposta.body).toEqual({
        ...criada,
        nome: 'Raízes do Nordeste - Teste Alterada',
        endereco: 'Av. Alterada, 20',
        uf: 'CE',
        horarioFuncionamento: 'Todos os dias 7h-22h',
        situacao: 'ABERTA',
      });
    });

    it('exige todos os campos', async () => {
      const criada = await criarUnidade();

      const resposta = await cenario
        .http()
        .put(`/unidades/${criada.id}`)
        .auth(admin.token, { type: 'bearer' })
        .send({ nome: 'Só o nome' })
        .expect(422);
      const corpo = resposta.body as RespostaErroDto;

      expect(corpo.details?.map((detalhe) => detalhe.field).sort()).toEqual([
        'cidade',
        'endereco',
        'horarioFuncionamento',
        'uf',
      ]);
    });

    it('responde 404 para unidade inexistente', async () => {
      const resposta = await cenario
        .http()
        .put(`/unidades/${ID_INEXISTENTE}`)
        .auth(admin.token, { type: 'bearer' })
        .send(dadosValidos())
        .expect(404);

      expect((resposta.body as RespostaErroDto).error).toBe(
        'UNIDADE_NAO_ENCONTRADA',
      );
    });
  });

  describe('PATCH /unidades/:id/situacao', () => {
    it('abre e fecha a unidade, ignorando outros campos', async () => {
      const criada = await criarUnidade();

      const aberta = await cenario
        .http()
        .patch(`/unidades/${criada.id}/situacao`)
        .auth(admin.token, { type: 'bearer' })
        .send({ situacao: 'ABERTA', nome: 'Nome ignorado' })
        .expect(200);
      expect(aberta.body).toEqual({ ...criada, situacao: 'ABERTA' });

      const fechada = await cenario
        .http()
        .patch(`/unidades/${criada.id}/situacao`)
        .auth(admin.token, { type: 'bearer' })
        .send({ situacao: 'FECHADA' })
        .expect(200);
      expect((fechada.body as UnidadeDto).situacao).toBe('FECHADA');
    });

    it('responde 422 para situação ausente ou inválida', async () => {
      const criada = await criarUnidade();

      for (const corpoEnviado of [{}, { situacao: 'aberta' }]) {
        const resposta = await cenario
          .http()
          .patch(`/unidades/${criada.id}/situacao`)
          .auth(admin.token, { type: 'bearer' })
          .send(corpoEnviado)
          .expect(422);

        expect((resposta.body as RespostaErroDto).details).toEqual([
          { field: 'situacao', issue: 'situacao deve ser ABERTA ou FECHADA' },
        ]);
      }
    });

    it('responde 404 para unidade inexistente', async () => {
      const resposta = await cenario
        .http()
        .patch(`/unidades/${ID_INEXISTENTE}/situacao`)
        .auth(admin.token, { type: 'bearer' })
        .send({ situacao: 'ABERTA' })
        .expect(404);

      expect((resposta.body as RespostaErroDto).error).toBe(
        'UNIDADE_NAO_ENCONTRADA',
      );
    });
  });

  describe('permissões', () => {
    let propria: UnidadeDto;
    let outra: UnidadeDto;
    let gerente: UsuarioDeTeste;
    let atendente: UsuarioDeTeste;

    beforeAll(async () => {
      propria = await criarUnidade();
      outra = await criarUnidade();
      gerente = await cenario.criarFuncionario(
        admin.token,
        'GERENTE',
        propria.id,
      );
      atendente = await cenario.criarFuncionario(
        admin.token,
        'ATENDENTE',
        propria.id,
      );
    });

    it('responde 401 ao cadastrar sem token', async () => {
      await cenario.http().post('/unidades').send(dadosValidos()).expect(401);
    });

    const escritasSoDoAdmin = [
      { metodo: 'post' as const, caminho: () => '/unidades' },
      { metodo: 'put' as const, caminho: () => `/unidades/${propria.id}` },
    ];

    for (const { metodo, caminho } of escritasSoDoAdmin) {
      it(`responde 403 FORBIDDEN ao GERENTE em ${metodo.toUpperCase()}`, async () => {
        const resposta = await cenario
          .http()
          [metodo](caminho())
          .auth(gerente.token, { type: 'bearer' })
          .send(dadosValidos())
          .expect(403);

        expect((resposta.body as RespostaErroDto).error).toBe('FORBIDDEN');
      });
    }

    it('GERENTE abre e fecha a própria unidade', async () => {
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

    it('responde 403 FORBIDDEN ao ATENDENTE, mesmo na própria unidade', async () => {
      const resposta = await cenario
        .http()
        .patch(`/unidades/${propria.id}/situacao`)
        .auth(atendente.token, { type: 'bearer' })
        .send({ situacao: 'FECHADA' })
        .expect(403);

      expect((resposta.body as RespostaErroDto).error).toBe('FORBIDDEN');
    });
  });

  it('documenta as rotas de unidades no Swagger', async () => {
    const resposta = await cenario.http().get('/docs-json').expect(200);
    const documento = resposta.body as OpenAPIObject;

    expect(Object.keys(documento.paths['/unidades'] ?? {}).sort()).toEqual([
      'get',
      'post',
    ]);
    expect(Object.keys(documento.paths['/unidades/{id}'] ?? {}).sort()).toEqual(
      ['get', 'put'],
    );
    expect(
      Object.keys(documento.paths['/unidades/{id}/situacao'] ?? {}),
    ).toEqual(['patch']);
  });
});
