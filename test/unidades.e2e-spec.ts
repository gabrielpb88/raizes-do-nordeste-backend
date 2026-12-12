import { INestApplication } from '@nestjs/common';
import { OpenAPIObject } from '@nestjs/swagger';
import { Test } from '@nestjs/testing';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/shared/infra/prisma/prisma.service';
import { RespostaErroDto } from '../src/shared/interfaces/erros/resposta-erro.dto';
import { configurarSwagger } from '../src/shared/interfaces/swagger';
import {
  UnidadeDto,
  UnidadesPaginadasDto,
} from '../src/unidades/interfaces/unidade.dto';

const ID_INEXISTENTE = 2147483647;

describe('Unidades (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  const cidade = `Cidade Teste ${randomUUID().slice(0, 8)}`;
  const idsCriados: number[] = [];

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
    const resposta = await request(app.getHttpServer())
      .post('/unidades')
      .send(dados)
      .expect(201);
    const unidade = resposta.body as UnidadeDto;
    idsCriados.push(unidade.id);

    return unidade;
  }

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication({ logger: false });
    configurarSwagger(app);
    await app.init();
    prisma = app.get(PrismaService);
  });

  afterAll(async () => {
    await prisma.client.unidade.deleteMany({
      where: { id: { in: idsCriados } },
    });
    await app.close();
  });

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
      const resposta = await request(app.getHttpServer())
        .post('/unidades')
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

      const resposta = await request(app.getHttpServer())
        .get(`/unidades/${criada.id}`)
        .expect(200);

      expect(resposta.body).toEqual(criada);
    });

    it('responde 404 UNIDADE_NAO_ENCONTRADA para id inexistente', async () => {
      const resposta = await request(app.getHttpServer())
        .get(`/unidades/${ID_INEXISTENTE}`)
        .expect(404);
      const corpo = resposta.body as RespostaErroDto;

      expect(corpo.error).toBe('UNIDADE_NAO_ENCONTRADA');
      expect(corpo.message).toBe(`Unidade ${ID_INEXISTENTE} não encontrada.`);
    });

    it('responde 422 para id inválido', async () => {
      const resposta = await request(app.getHttpServer())
        .get('/unidades/abc')
        .expect(422);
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
      await request(app.getHttpServer())
        .patch(`/unidades/${segunda.id}/situacao`)
        .send({ situacao: 'ABERTA' })
        .expect(200);

      const todas = await request(app.getHttpServer())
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

      const abertas = await request(app.getHttpServer())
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

      const primeiraPagina = await request(app.getHttpServer())
        .get('/unidades')
        .query({ cidade, page: 1, limit: 1 })
        .expect(200);
      const pagina = primeiraPagina.body as UnidadesPaginadasDto;
      expect(pagina.itens).toHaveLength(1);
      expect(pagina.limite).toBe(1);
      expect(pagina.totalPaginas).toBe(pagina.total);
    });

    it('responde 422 para situação inválida no filtro', async () => {
      const resposta = await request(app.getHttpServer())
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
      await request(app.getHttpServer())
        .patch(`/unidades/${criada.id}/situacao`)
        .send({ situacao: 'ABERTA' })
        .expect(200);

      const resposta = await request(app.getHttpServer())
        .put(`/unidades/${criada.id}`)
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

      const resposta = await request(app.getHttpServer())
        .put(`/unidades/${criada.id}`)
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
      const resposta = await request(app.getHttpServer())
        .put(`/unidades/${ID_INEXISTENTE}`)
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

      const aberta = await request(app.getHttpServer())
        .patch(`/unidades/${criada.id}/situacao`)
        .send({ situacao: 'ABERTA', nome: 'Nome ignorado' })
        .expect(200);
      expect(aberta.body).toEqual({ ...criada, situacao: 'ABERTA' });

      const fechada = await request(app.getHttpServer())
        .patch(`/unidades/${criada.id}/situacao`)
        .send({ situacao: 'FECHADA' })
        .expect(200);
      expect((fechada.body as UnidadeDto).situacao).toBe('FECHADA');
    });

    it('responde 422 para situação ausente ou inválida', async () => {
      const criada = await criarUnidade();

      for (const corpoEnviado of [{}, { situacao: 'aberta' }]) {
        const resposta = await request(app.getHttpServer())
          .patch(`/unidades/${criada.id}/situacao`)
          .send(corpoEnviado)
          .expect(422);

        expect((resposta.body as RespostaErroDto).details).toEqual([
          { field: 'situacao', issue: 'situacao deve ser ABERTA ou FECHADA' },
        ]);
      }
    });

    it('responde 404 para unidade inexistente', async () => {
      const resposta = await request(app.getHttpServer())
        .patch(`/unidades/${ID_INEXISTENTE}/situacao`)
        .send({ situacao: 'ABERTA' })
        .expect(404);

      expect((resposta.body as RespostaErroDto).error).toBe(
        'UNIDADE_NAO_ENCONTRADA',
      );
    });
  });

  it('documenta as rotas de unidades no Swagger', async () => {
    const resposta = await request(app.getHttpServer())
      .get('/docs-json')
      .expect(200);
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
