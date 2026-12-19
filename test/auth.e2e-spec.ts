import { JwtService } from '@nestjs/jwt';
import { TokenDto } from '../src/auth/interfaces/token.dto';
import { RespostaErroDto } from '../src/shared/interfaces/erros/resposta-erro.dto';
import { Cenario, SENHA_TESTE, UsuarioDeTeste } from './apoio/cenario';

describe('Autenticação (e2e)', () => {
  let cenario: Cenario;
  let admin: UsuarioDeTeste;
  let gerente: UsuarioDeTeste;
  let unidadeId: number;

  beforeAll(async () => {
    cenario = await Cenario.iniciar();
    admin = await cenario.criarAdmin();
    unidadeId = (await cenario.criarUnidade(admin.token)).id;
    gerente = await cenario.criarFuncionario(admin.token, 'GERENTE', unidadeId);
  });

  afterAll(() => cenario.encerrar());

  describe('POST /auth/login', () => {
    it('autentica por e-mail e devolve um token Bearer com expiração', async () => {
      const resposta = await cenario
        .http()
        .post('/auth/login')
        .send({ email: admin.email!.toUpperCase(), senha: SENHA_TESTE })
        .expect(200);
      const corpo = resposta.body as TokenDto;

      expect(corpo.tipo).toBe('Bearer');
      expect(new Date(corpo.expiraEm).getTime()).toBeGreaterThan(Date.now());

      const payload = cenario.app
        .get(JwtService)
        .decode<Record<string, unknown>>(corpo.token);
      expect(payload).toMatchObject({
        sub: admin.id,
        perfil: 'ADMIN',
        unidadeId: null,
      });
    });

    it('autentica funcionário por matrícula, com a unidade no token', async () => {
      const token = await cenario.entrar({
        matricula: gerente.matricula!,
        senha: SENHA_TESTE,
      });

      const payload = cenario.app
        .get(JwtService)
        .decode<Record<string, unknown>>(token);
      expect(payload).toMatchObject({ perfil: 'GERENTE', unidadeId });
    });

    it('responde 401 CREDENCIAIS_INVALIDAS para senha errada', async () => {
      const resposta = await cenario
        .http()
        .post('/auth/login')
        .send({ email: admin.email, senha: 'Errada@2026' })
        .expect(401);

      expect(resposta.body).toMatchObject({
        error: 'CREDENCIAIS_INVALIDAS',
        message: 'Credenciais inválidas.',
      });
    });

    it('responde 422 sem email nem matricula', async () => {
      const resposta = await cenario
        .http()
        .post('/auth/login')
        .send({ senha: SENHA_TESTE })
        .expect(422);

      expect((resposta.body as RespostaErroDto).details).toEqual([
        { field: 'email', issue: 'informe email ou matricula' },
      ]);
    });
  });

  describe('rotas protegidas', () => {
    const tokensRecusados = [
      { descricao: 'sem token', token: () => undefined },
      {
        descricao: 'com token expirado',
        token: () =>
          cenario.app.get(JwtService).sign(
            {
              sub: admin.id,
              perfil: 'ADMIN',
              unidadeId: null,
            },
            { expiresIn: -10 },
          ),
      },
    ];

    for (const { descricao, token } of tokensRecusados) {
      it(`responde 401 UNAUTHORIZED ${descricao}`, async () => {
        const requisicao = cenario.http().get('/usuarios/me');
        const valor = token();
        if (valor) {
          requisicao.auth(valor, { type: 'bearer' });
        }

        const resposta = await requisicao.expect(401);

        expect(resposta.body).toMatchObject({
          error: 'UNAUTHORIZED',
          message: 'Authentication required.',
        });
      });
    }

    it('responde 403 FORBIDDEN para perfil sem permissão', async () => {
      const cliente = await cenario.criarCliente();

      const resposta = await cenario
        .http()
        .post('/unidades')
        .auth(cliente.token, { type: 'bearer' })
        .send({})
        .expect(403);

      expect(resposta.body).toMatchObject({
        error: 'FORBIDDEN',
        message: 'Access denied for this role.',
      });
    });
  });

  describe('funcionário desativado', () => {
    it('perde o acesso: o token antigo e o login passam a responder 401', async () => {
      const atendente = await cenario.criarFuncionario(
        admin.token,
        'ATENDENTE',
        unidadeId,
      );

      await cenario
        .http()
        .patch(`/usuarios/funcionarios/${atendente.id}/ativo`)
        .auth(gerente.token, { type: 'bearer' })
        .send({ ativo: false })
        .expect(200);

      await cenario
        .http()
        .get('/usuarios/me')
        .auth(atendente.token, { type: 'bearer' })
        .expect(401);
      const login = await cenario
        .http()
        .post('/auth/login')
        .send({ matricula: atendente.matricula, senha: SENHA_TESTE })
        .expect(401);
      expect((login.body as RespostaErroDto).error).toBe(
        'CREDENCIAIS_INVALIDAS',
      );
    });
  });
});
