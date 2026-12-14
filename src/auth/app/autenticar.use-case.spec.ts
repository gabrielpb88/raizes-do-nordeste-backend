import { UsuarioAutenticado } from '../../shared/domain/usuario-autenticado';
import { PasswordHasher } from '../../usuarios/domain/password-hasher';
import { Usuario } from '../../usuarios/domain/usuario';
import { UsuarioRepository } from '../../usuarios/domain/usuario.repository';
import { CredenciaisInvalidas } from '../domain/credenciais-invalidas.error';
import { EmissorToken, TokenEmitido } from '../domain/emissor-token';
import { AutenticarUseCase, Credenciais } from './autenticar.use-case';

const cliente = Usuario.restaurar({
  id: 1,
  nome: 'Maria',
  email: 'maria@email.com.br',
  matricula: null,
  senhaHash: 'hash:Cuscuz@2026',
  perfil: 'CLIENTE',
  unidadeId: null,
  ativo: true,
  criadoEm: new Date(),
});

const gerente = Usuario.restaurar({
  id: 2,
  nome: 'Gerente',
  email: null,
  matricula: '1001',
  senhaHash: 'hash:Raizes@Nordeste',
  perfil: 'GERENTE',
  unidadeId: 7,
  ativo: true,
  criadoEm: new Date(),
});

const atendenteInativo = Usuario.restaurar({
  id: 3,
  nome: 'Inativo',
  email: null,
  matricula: '1002',
  senhaHash: 'hash:Raizes@Nordeste',
  perfil: 'ATENDENTE',
  unidadeId: 7,
  ativo: false,
  criadoEm: new Date(),
});

const usuarios = [cliente, gerente, atendenteInativo];

const repositorio = {
  buscarPorEmail: (email: string) =>
    Promise.resolve(usuarios.find((u) => u.email === email) ?? null),
  buscarPorMatricula: (matricula: string) =>
    Promise.resolve(usuarios.find((u) => u.matricula === matricula) ?? null),
} as UsuarioRepository;

class EmissorTokenFalso extends EmissorToken {
  emitir(usuario: UsuarioAutenticado): Promise<TokenEmitido> {
    return Promise.resolve({
      token: `token-${usuario.id}-${usuario.perfil}-${usuario.unidadeId}`,
      expiraEm: new Date('2026-12-12T20:00:00.000Z'),
    });
  }
}

const credenciaisRecusadas: { descricao: string; credenciais: Credenciais }[] =
  [
    {
      descricao: 'senha errada',
      credenciais: { email: 'maria@email.com.br', senha: 'errada' },
    },
    {
      descricao: 'e-mail inexistente',
      credenciais: { email: 'ninguem@email.com.br', senha: 'Cuscuz@2026' },
    },
    {
      descricao: 'matrícula inexistente',
      credenciais: { matricula: '9999', senha: 'Raizes@Nordeste' },
    },
    {
      descricao: 'funcionário inativo',
      credenciais: { matricula: '1002', senha: 'Raizes@Nordeste' },
    },
  ];

describe('AutenticarUseCase', () => {
  let verify: jest.Mock<Promise<boolean>, [string, string]>;
  let autenticar: AutenticarUseCase;

  beforeEach(() => {
    verify = jest.fn((senha: string, hash: string) =>
      Promise.resolve(hash === `hash:${senha}`),
    );
    const hasher = {
      hash: (senha: string) => Promise.resolve(`ficticio:${senha}`),
      verify,
    } as PasswordHasher;

    autenticar = new AutenticarUseCase(
      repositorio,
      hasher,
      new EmissorTokenFalso(),
    );
  });

  it('autentica cliente por e-mail', async () => {
    await expect(
      autenticar.executar({
        email: 'maria@email.com.br',
        senha: 'Cuscuz@2026',
      }),
    ).resolves.toEqual({
      token: 'token-1-CLIENTE-null',
      expiraEm: new Date('2026-12-12T20:00:00.000Z'),
    });
  });

  it('autentica funcionário por matrícula, com a unidade no token', async () => {
    await expect(
      autenticar.executar({ matricula: '1001', senha: 'Raizes@Nordeste' }),
    ).resolves.toMatchObject({ token: 'token-2-GERENTE-7' });
  });

  for (const { descricao, credenciais } of credenciaisRecusadas) {
    it(`recusa com CredenciaisInvalidas: ${descricao}`, async () => {
      await expect(autenticar.executar(credenciais)).rejects.toBeInstanceOf(
        CredenciaisInvalidas,
      );
    });
  }

  it('confere a senha mesmo quando o usuário não existe', async () => {
    await autenticar
      .executar({ email: 'ninguem@email.com.br', senha: 'Cuscuz@2026' })
      .catch(() => undefined);

    expect(verify).toHaveBeenCalledWith(
      'Cuscuz@2026',
      expect.stringMatching(/^ficticio:/),
    );
  });
});
