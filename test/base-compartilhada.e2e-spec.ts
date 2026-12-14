import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  INestApplication,
  Post,
  Query,
} from '@nestjs/common';
import { OpenAPIObject } from '@nestjs/swagger';
import { Test } from '@nestjs/testing';
import { IsIn, IsString } from 'class-validator';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { ErroDominio } from '../src/shared/domain/erro-dominio';
import { Publica } from '../src/shared/interfaces/auth/publica.decorator';
import { RespostaErroDto } from '../src/shared/interfaces/erros/resposta-erro.dto';
import { ConsultaPaginadaDto } from '../src/shared/interfaces/paginacao/consulta-paginada.dto';
import { configurarSwagger } from '../src/shared/interfaces/swagger';

class EstoqueInsuficiente extends ErroDominio {
  constructor() {
    super('ESTOQUE_INSUFICIENTE', 'Estoque insuficiente.', 'CONFLITO');
  }
}

class CorpoTesteDto {
  @IsString({ message: 'nome deve ser um texto' })
  nome!: string;

  @IsIn(['APP', 'TOTEM'], { message: 'canalPedido deve ser APP ou TOTEM' })
  canalPedido!: string;
}

@Publica()
@Controller('teste')
class ControllerDeTeste {
  @Post('validacao')
  validar(@Body() corpo: CorpoTesteDto) {
    return corpo;
  }

  @Get('paginacao')
  paginar(@Query() consulta: ConsultaPaginadaDto) {
    return consulta.paraPaginacao();
  }

  @Get('erro-dominio')
  erroDominio() {
    throw new EstoqueInsuficiente();
  }

  @Get('proibido')
  proibido() {
    throw new ForbiddenException();
  }

  @Get('erro-inesperado')
  erroInesperado() {
    throw new Error('internal detail that must not leak');
  }
}

const paginacoesInvalidas = [
  {
    query: 'page=0',
    campo: 'page',
    problema: 'page deve ser maior ou igual a 1',
  },
  {
    query: 'limit=101',
    campo: 'limit',
    problema: 'limit deve ser no máximo 100',
  },
  {
    query: 'page=abc',
    campo: 'page',
    problema: 'page deve ser um número inteiro',
  },
];

const FORMATO_UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

describe('Base compartilhada (e2e)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
      controllers: [ControllerDeTeste],
    }).compile();

    app = moduleRef.createNestApplication({ logger: false });
    configurarSwagger(app);
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  describe('request id', () => {
    it('gera um X-Request-Id e o repete no corpo do erro', async () => {
      const resposta = await request(app.getHttpServer())
        .get('/rota-inexistente')
        .expect(404);

      const requestId = resposta.header['x-request-id'];
      expect(requestId).toMatch(FORMATO_UUID);
      expect(resposta.body).toEqual({
        error: 'NOT_FOUND',
        message: 'Route GET /rota-inexistente not found.',
        details: [],
        timestamp: expect.any(String) as string,
        path: '/rota-inexistente',
        requestId,
      });
    });

    it('reaproveita o X-Request-Id enviado quando é um UUID', async () => {
      const enviado = '5f0c2a52-3a8e-4b7e-9d0f-6a1d2b3c4d5e';

      const resposta = await request(app.getHttpServer())
        .get('/health')
        .set('X-Request-Id', enviado)
        .expect(200);

      expect(resposta.header['x-request-id']).toBe(enviado);
    });

    it('substitui um X-Request-Id que não é UUID', async () => {
      const resposta = await request(app.getHttpServer())
        .get('/health')
        .set('X-Request-Id', 'qualquer-coisa')
        .expect(200);

      expect(resposta.header['x-request-id']).toMatch(FORMATO_UUID);
    });
  });

  describe('validação', () => {
    it('responde 422 com os campos inválidos em details', async () => {
      const resposta = await request(app.getHttpServer())
        .post('/teste/validacao')
        .send({ nome: 10, canalPedido: 'FAX' })
        .expect(422);

      expect(resposta.body).toMatchObject({
        error: 'VALIDATION_ERROR',
        message: 'Invalid request data.',
        details: [
          { field: 'nome', issue: 'nome deve ser um texto' },
          {
            field: 'canalPedido',
            issue: 'canalPedido deve ser APP ou TOTEM',
          },
        ],
        path: '/teste/validacao',
      });
    });

    it('ignora campos não declarados no DTO', async () => {
      const resposta = await request(app.getHttpServer())
        .post('/teste/validacao')
        .send({ nome: 'Cuscuz', canalPedido: 'APP', preco: 0.01 })
        .expect(201);

      expect(resposta.body).toEqual({ nome: 'Cuscuz', canalPedido: 'APP' });
    });

    it('responde 400 para JSON malformado', async () => {
      const resposta = await request(app.getHttpServer())
        .post('/teste/validacao')
        .set('Content-Type', 'application/json')
        .send('{"nome": ')
        .expect(400);

      expect(resposta.body).toMatchObject({
        error: 'BAD_REQUEST',
        message: 'Request body is not valid JSON.',
      });
      const requestId = resposta.header['x-request-id'];
      expect(requestId).toMatch(FORMATO_UUID);
      expect((resposta.body as RespostaErroDto).requestId).toBe(requestId);
    });
  });

  describe('paginação', () => {
    it('usa page=1 e limit=20 quando não são informados', async () => {
      const resposta = await request(app.getHttpServer())
        .get('/teste/paginacao')
        .expect(200);

      expect(resposta.body).toEqual({ pagina: 1, limite: 20 });
    });

    it('converte page e limit da query para número', async () => {
      const resposta = await request(app.getHttpServer())
        .get('/teste/paginacao?page=3&limit=50')
        .expect(200);

      expect(resposta.body).toEqual({ pagina: 3, limite: 50 });
    });

    for (const { query, campo, problema } of paginacoesInvalidas) {
      it(`recusa ${query} com 422`, async () => {
        const resposta = await request(app.getHttpServer())
          .get(`/teste/paginacao?${query}`)
          .expect(422);

        const corpo = resposta.body as RespostaErroDto;
        expect(corpo.details).toEqual([{ field: campo, issue: problema }]);
      });
    }
  });

  describe('erros', () => {
    it('converte erro de domínio de conflito em 409 com o código da regra', async () => {
      const resposta = await request(app.getHttpServer())
        .get('/teste/erro-dominio')
        .expect(409);

      expect(resposta.body).toMatchObject({
        error: 'ESTOQUE_INSUFICIENTE',
        message: 'Estoque insuficiente.',
      });
    });

    it('responde 403 no formato padrão', async () => {
      const resposta = await request(app.getHttpServer())
        .get('/teste/proibido')
        .expect(403);

      expect(resposta.body).toMatchObject({
        error: 'FORBIDDEN',
        message: 'Access denied for this role.',
      });
    });

    it('responde 500 sem expor o erro interno', async () => {
      const resposta = await request(app.getHttpServer())
        .get('/teste/erro-inesperado')
        .expect(500);

      expect(resposta.body).toMatchObject({
        error: 'INTERNAL_ERROR',
        message: 'Internal server error.',
      });
      expect(JSON.stringify(resposta.body)).not.toContain('internal detail');
    });
  });

  describe('Swagger', () => {
    it('publica o contrato OpenAPI com autenticação Bearer', async () => {
      const resposta = await request(app.getHttpServer())
        .get('/docs-json')
        .expect(200);

      const contrato = resposta.body as OpenAPIObject;
      expect(contrato.info.title).toBe('API Raízes do Nordeste');
      expect(contrato.components?.securitySchemes?.bearer).toMatchObject({
        type: 'http',
        scheme: 'bearer',
      });
      expect(contrato.components?.schemas?.RespostaErroDto).toBeDefined();
    });
  });
});
