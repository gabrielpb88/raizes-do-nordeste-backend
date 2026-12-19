import { randomUUID } from 'node:crypto';
import { RespostaErroDto } from '../src/shared/interfaces/erros/resposta-erro.dto';
import {
  FuncionariosPaginadosDto,
  UsuarioDto,
} from '../src/usuarios/interfaces/usuario.dto';
import { Cenario, SENHA_TESTE, UsuarioDeTeste } from './apoio/cenario';

const ID_INEXISTENTE = 2147483647;
const NOVA_SENHA = 'NovaSenha@2026';

describe('Usuários (e2e)', () => {
  let cenario: Cenario;
  let admin: UsuarioDeTeste;
  let unidadeA: number;
  let unidadeB: number;
  let gerenteA: UsuarioDeTeste;
  let gerenteB: UsuarioDeTeste;

  beforeAll(async () => {
    cenario = await Cenario.iniciar();
    admin = await cenario.criarAdmin();
    unidadeA = (await cenario.criarUnidade(admin.token)).id;
    unidadeB = (await cenario.criarUnidade(admin.token)).id;
    gerenteA = await cenario.criarFuncionario(admin.token, 'GERENTE', unidadeA);
    gerenteB = await cenario.criarFuncionario(admin.token, 'GERENTE', unidadeB);
  });

  afterAll(() => cenario.encerrar());

  describe('POST /usuarios (cadastro de cliente)', () => {
    it('cadastra o cliente sem devolver senha nem hash', async () => {
      const email = `Nova.Cliente-${randomUUID()}@Email.com.br`;

      const resposta = await cenario
        .http()
        .post('/usuarios')
        .send({
          nome: ' Nova Cliente ',
          email,
          senha: SENHA_TESTE,
          perfil: 'ADMIN',
          cpf: '12345678900',
        })
        .expect(201);
      const corpo = resposta.body as UsuarioDto;
      cenario.registrarUsuario(corpo.id);

      expect(corpo).toEqual({
        id: expect.any(Number) as number,
        nome: 'Nova Cliente',
        email: email.toLowerCase(),
        matricula: null,
        perfil: 'CLIENTE',
        unidadeId: null,
        ativo: true,
        criadoEm: expect.any(String) as string,
      });
      expect(JSON.stringify(corpo)).not.toMatch(/senha|hash|argon/i);
    });

    it('responde 409 EMAIL_JA_CADASTRADO para e-mail repetido', async () => {
      const cliente = await cenario.criarCliente();

      const resposta = await cenario
        .http()
        .post('/usuarios')
        .send({
          nome: 'Outro',
          email: cliente.email!.toUpperCase(),
          senha: SENHA_TESTE,
        })
        .expect(409);

      expect(resposta.body).toMatchObject({
        error: 'EMAIL_JA_CADASTRADO',
        message: 'E-mail já cadastrado.',
      });
    });

    it('responde 422 com uma mensagem por campo inválido', async () => {
      const resposta = await cenario
        .http()
        .post('/usuarios')
        .send({ email: 'nao-e-email', senha: 'curta' })
        .expect(422);

      expect((resposta.body as RespostaErroDto).details).toEqual([
        { field: 'nome', issue: 'nome é obrigatório' },
        { field: 'email', issue: 'email deve ser um e-mail válido' },
        { field: 'senha', issue: 'senha deve ter entre 6 e 32 caracteres' },
      ]);
    });
  });

  describe('GET /usuarios/me e PATCH /usuarios/me/senha', () => {
    it('devolve os dados do usuário logado', async () => {
      const resposta = await cenario
        .http()
        .get('/usuarios/me')
        .auth(gerenteA.token, { type: 'bearer' })
        .expect(200);

      expect(resposta.body).toMatchObject({
        id: gerenteA.id,
        perfil: 'GERENTE',
        unidadeId: unidadeA,
        matricula: gerenteA.matricula,
        email: null,
      });
    });

    it('troca a própria senha com a senha atual', async () => {
      const cliente = await cenario.criarCliente();

      await cenario
        .http()
        .patch('/usuarios/me/senha')
        .auth(cliente.token, { type: 'bearer' })
        .send({ senhaAtual: SENHA_TESTE, novaSenha: NOVA_SENHA })
        .expect(204);

      await cenario.entrar({ email: cliente.email!, senha: NOVA_SENHA });
      await cenario
        .http()
        .post('/auth/login')
        .send({ email: cliente.email, senha: SENHA_TESTE })
        .expect(401);
    });

    it('responde 422 SENHA_ATUAL_INCORRETA quando a senha atual não confere', async () => {
      const atendente = await cenario.criarFuncionario(
        gerenteA.token,
        'ATENDENTE',
        unidadeA,
      );

      const resposta = await cenario
        .http()
        .patch('/usuarios/me/senha')
        .auth(atendente.token, { type: 'bearer' })
        .send({ senhaAtual: 'Errada@2026', novaSenha: NOVA_SENHA })
        .expect(422);

      expect(resposta.body).toMatchObject({
        error: 'SENHA_ATUAL_INCORRETA',
        message: 'A senha atual está incorreta.',
      });
    });
  });

  describe('POST /usuarios/funcionarios', () => {
    it('ADMIN cadastra GERENTE com matrícula de quatro dígitos gerada', async () => {
      const gerente = await cenario.criarFuncionario(
        admin.token,
        'GERENTE',
        unidadeB,
      );

      expect(gerente.matricula).toMatch(/^\d{4}$/);
      expect(gerente).toMatchObject({
        perfil: 'GERENTE',
        unidadeId: unidadeB,
        email: null,
        ativo: true,
      });
    });

    it('responde 403 ACESSO_NEGADO ao GERENTE que cadastra outro GERENTE', async () => {
      const resposta = await cenario
        .http()
        .post('/usuarios/funcionarios')
        .auth(gerenteA.token, { type: 'bearer' })
        .send({
          nome: 'Não Cadastrado',
          senha: SENHA_TESTE,
          perfil: 'GERENTE',
          unidadeId: unidadeA,
        })
        .expect(403);

      expect((resposta.body as RespostaErroDto).error).toBe('ACESSO_NEGADO');
    });

    it('responde 404 UNIDADE_NAO_ENCONTRADA para unidade inexistente', async () => {
      const resposta = await cenario
        .http()
        .post('/usuarios/funcionarios')
        .auth(admin.token, { type: 'bearer' })
        .send({
          nome: 'Sem Unidade',
          perfil: 'ATENDENTE',
          unidadeId: ID_INEXISTENTE,
          senha: SENHA_TESTE,
        })
        .expect(404);

      expect((resposta.body as RespostaErroDto).error).toBe(
        'UNIDADE_NAO_ENCONTRADA',
      );
    });
  });

  describe('GET /usuarios/funcionarios', () => {
    it('GERENTE lista só ATENDENTE e COZINHA da própria unidade', async () => {
      await cenario.criarFuncionario(gerenteB.token, 'COZINHA', unidadeB);

      const resposta = await cenario
        .http()
        .get('/usuarios/funcionarios')
        .query({ limit: 100 })
        .auth(gerenteB.token, { type: 'bearer' })
        .expect(200);
      const pagina = resposta.body as FuncionariosPaginadosDto;

      expect(pagina.itens.length).toBeGreaterThan(0);
      for (const funcionario of pagina.itens) {
        expect(funcionario.unidadeId).toBe(unidadeB);
        expect(['ATENDENTE', 'COZINHA']).toContain(funcionario.perfil);
      }
    });
  });

  describe('PATCH /usuarios/:id/senha', () => {
    it('GERENTE redefine a senha de um atendente da própria unidade', async () => {
      const atendente = await cenario.criarFuncionario(
        gerenteA.token,
        'ATENDENTE',
        unidadeA,
      );

      await cenario
        .http()
        .patch(`/usuarios/${atendente.id}/senha`)
        .auth(gerenteA.token, { type: 'bearer' })
        .send({ novaSenha: NOVA_SENHA })
        .expect(204);

      await cenario.entrar({
        matricula: atendente.matricula!,
        senha: NOVA_SENHA,
      });
    });

    it('responde 403 ACESSO_NEGADO quando o GERENTE tenta redefinir a senha de um cliente', async () => {
      const cliente = await cenario.criarCliente();

      const resposta = await cenario
        .http()
        .patch(`/usuarios/${cliente.id}/senha`)
        .auth(gerenteA.token, { type: 'bearer' })
        .send({ novaSenha: NOVA_SENHA })
        .expect(403);

      expect((resposta.body as RespostaErroDto).error).toBe('ACESSO_NEGADO');
    });
  });
});
