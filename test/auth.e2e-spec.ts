import { JwtService } from '@nestjs/jwt';
import * as jsonwebtoken from 'jsonwebtoken';
import { TokenDto } from '../src/auth/interfaces/token.dto';
import { RespostaErroDto } from '../src/shared/interfaces/erros/resposta-erro.dto';
import { UsuarioDto } from '../src/usuarios/interfaces/usuario.dto';
import { Cenario, SENHA_TESTE, UsuarioDeTeste } from './apoio/cenario';

describe('Autenticação (e2e)', () => {
  let cenario: Cenario;
  let admin: UsuarioDeTeste;
  let gerente: UsuarioDeTeste;
  let unidadeId: number;
  let matriculaLivre: string;

  beforeAll(async () => {
    cenario = await Cenario.iniciar();
    admin = await cenario.criarAdmin();
    unidadeId = (await cenario.criarUnidade(admin.token)).id;
    gerente = await cenario.criarFuncionario(admin.token, 'GERENTE', unidadeId);
    const usadas = new Set(
      (
        await cenario.prisma.client.usuario.findMany({
          select: { matricula: true },
        })
      ).map(({ matricula }) => matricula),
    );
    matriculaLivre = [...Array(10000).keys()]
      .map((numero) => numero.toString().padStart(4, '0'))
      .find((matricula) => !usadas.has(matricula))!;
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

      expect(Object.keys(corpo).sort()).toEqual(['expiraEm', 'tipo', 'token']);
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

    const credenciaisRecusadas = [
      {
        descricao: 'senha errada',
        corpo: () => ({ email: admin.email, senha: 'Errada@2026' }),
      },
      {
        descricao: 'e-mail inexistente',
        corpo: () => ({ email: 'ninguem@email.com.br', senha: SENHA_TESTE }),
      },
      {
        descricao: 'matrícula inexistente',
        corpo: () => ({ matricula: matriculaLivre, senha: SENHA_TESTE }),
      },
    ];

    for (const { descricao, corpo } of credenciaisRecusadas) {
      it(`responde 401 CREDENCIAIS_INVALIDAS para ${descricao}`, async () => {
        const resposta = await cenario
          .http()
          .post('/auth/login')
          .send(corpo())
          .expect(401);

        expect(resposta.body).toMatchObject({
          error: 'CREDENCIAIS_INVALIDAS',
          message: 'Credenciais inválidas.',
        });
      });
    }

    const corposInvalidos = [
      {
        descricao: 'sem email nem matricula',
        corpo: { senha: SENHA_TESTE },
        details: [{ field: 'email', issue: 'informe email ou matricula' }],
      },
      {
        descricao: 'com email e matricula',
        corpo: {
          email: 'a@email.com.br',
          matricula: '1001',
          senha: SENHA_TESTE,
        },
        details: [
          {
            field: 'matricula',
            issue: 'informe email ou matricula, não os dois',
          },
        ],
      },
      {
        descricao: 'com matrícula fora do formato e sem senha',
        corpo: { matricula: '12a' },
        details: [
          { field: 'matricula', issue: 'matricula deve ter quatro dígitos' },
          { field: 'senha', issue: 'senha é obrigatória' },
        ],
      },
    ];

    for (const { descricao, corpo, details } of corposInvalidos) {
      it(`responde 422 ${descricao}`, async () => {
        const resposta = await cenario
          .http()
          .post('/auth/login')
          .send(corpo)
          .expect(422);

        expect((resposta.body as RespostaErroDto).details).toEqual(details);
      });
    }
  });

  describe('rotas protegidas', () => {
    it('aceita o token válido', async () => {
      const resposta = await cenario
        .http()
        .get('/usuarios/me')
        .auth(gerente.token, { type: 'bearer' })
        .expect(200);

      expect((resposta.body as UsuarioDto).id).toBe(gerente.id);
    });

    const tokensRecusados = [
      { descricao: 'sem token', token: () => undefined },
      { descricao: 'com token malformado', token: () => 'nao-e-um-jwt' },
      {
        descricao: 'com token assinado por outra chave',
        token: () =>
          jsonwebtoken.sign(
            { sub: admin.id, perfil: 'ADMIN', unidadeId: null },
            'outra-chave-com-mais-de-trinta-e-dois-caracteres',
          ),
      },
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

    it('mantém públicas as rotas marcadas como públicas', async () => {
      await cenario.http().get('/health').expect(200);
      await cenario.http().get('/unidades').expect(200);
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
