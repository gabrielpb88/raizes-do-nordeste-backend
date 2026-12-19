import { AcessoNegado } from '../../shared/domain/acesso-negado.error';
import { UsuarioAutenticado } from '../../shared/domain/usuario-autenticado';
import { BuscarUnidadeUseCase } from '../../unidades/app/buscar-unidade.use-case';
import { Unidade } from '../../unidades/domain/unidade';
import { EmailJaCadastrado } from '../domain/email-ja-cadastrado.error';
import { GeradorMatricula } from '../domain/gerador-matricula';
import { MatriculaJaCadastrada } from '../domain/matricula-ja-cadastrada.error';
import { PasswordHasher } from '../domain/password-hasher';
import { SenhaAtualIncorreta } from '../domain/senha-atual-incorreta.error';
import { Usuario } from '../domain/usuario';
import {
  PaginaUsuarios,
  UsuarioRepository,
} from '../domain/usuario.repository';
import { BuscarUsuarioUseCase } from './buscar-usuario.use-case';
import { CadastrarClienteUseCase } from './cadastrar-cliente.use-case';
import { CadastrarFuncionarioUseCase } from './cadastrar-funcionario.use-case';
import { RedefinirSenhaUseCase } from './redefinir-senha.use-case';
import { TrocarPropriaSenhaUseCase } from './trocar-propria-senha.use-case';

class UsuarioRepositoryEmMemoria extends UsuarioRepository {
  private readonly registros = new Map<number, Usuario>();
  private proximoId = 1;

  buscarPorId(id: number): Promise<Usuario | null> {
    return Promise.resolve(this.registros.get(id) ?? null);
  }

  buscarPorEmail(email: string): Promise<Usuario | null> {
    return Promise.resolve(
      [...this.registros.values()].find(
        (usuario) => usuario.email === email.trim().toLowerCase(),
      ) ?? null,
    );
  }

  buscarPorMatricula(matricula: string): Promise<Usuario | null> {
    return Promise.resolve(
      [...this.registros.values()].find(
        (usuario) => usuario.matricula === matricula,
      ) ?? null,
    );
  }

  listarFuncionarios(): Promise<PaginaUsuarios> {
    return Promise.resolve({ itens: [], total: 0 });
  }

  salvar(usuario: Usuario): Promise<Usuario> {
    const conflitoMatricula = [...this.registros.values()].some(
      (outro) =>
        outro.id !== usuario.id &&
        usuario.matricula !== null &&
        outro.matricula === usuario.matricula,
    );

    if (conflitoMatricula) {
      return Promise.reject(new MatriculaJaCadastrada());
    }

    const salvo = Usuario.restaurar({
      id: usuario.id ?? this.proximoId++,
      nome: usuario.nome,
      email: usuario.email,
      matricula: usuario.matricula,
      senhaHash: usuario.senhaHash,
      perfil: usuario.perfil,
      unidadeId: usuario.unidadeId,
      ativo: usuario.ativo,
      criadoEm: usuario.criadoEm ?? new Date(),
    });
    this.registros.set(salvo.id!, salvo);

    return Promise.resolve(salvo);
  }
}

class PasswordHasherFalso extends PasswordHasher {
  hash(senha: string): Promise<string> {
    return Promise.resolve(`hash:${senha}`);
  }

  verify(senha: string, hash: string): Promise<boolean> {
    return Promise.resolve(hash === `hash:${senha}`);
  }
}

class GeradorMatriculaRoteirizado extends GeradorMatricula {
  constructor(private readonly roteiro: string[]) {
    super();
  }

  gerar(): string {
    return this.roteiro.shift() ?? '9999';
  }
}

const UNIDADE_RECIFE = 1;

function buscarUnidadeFalso(): BuscarUnidadeUseCase {
  return {
    executar: (id: number) => Promise.resolve({ id } as Unidade),
  } as BuscarUnidadeUseCase;
}

const gerenteRecife: UsuarioAutenticado = {
  id: 101,
  perfil: 'GERENTE',
  unidadeId: UNIDADE_RECIFE,
};

describe('Casos de uso de usuários', () => {
  let repositorio: UsuarioRepositoryEmMemoria;
  let hasher: PasswordHasherFalso;
  let buscarUsuario: BuscarUsuarioUseCase;

  const cadastrarFuncionario = (roteiro: string[]) =>
    new CadastrarFuncionarioUseCase(
      repositorio,
      buscarUnidadeFalso(),
      hasher,
      new GeradorMatriculaRoteirizado(roteiro),
    );

  beforeEach(() => {
    repositorio = new UsuarioRepositoryEmMemoria();
    hasher = new PasswordHasherFalso();
    buscarUsuario = new BuscarUsuarioUseCase(repositorio);
  });

  describe('CadastrarClienteUseCase', () => {
    it('cadastra o cliente com a senha em hash', async () => {
      const cadastrar = new CadastrarClienteUseCase(repositorio, hasher);

      const cliente = await cadastrar.executar({
        nome: 'Maria',
        email: 'Maria@Email.com.br',
        senha: 'Cuscuz@2026',
      });

      expect(cliente).toMatchObject({
        id: 1,
        email: 'maria@email.com.br',
        perfil: 'CLIENTE',
        senhaHash: 'hash:Cuscuz@2026',
      });
    });

    it('recusa e-mail já cadastrado, sem diferenciar maiúsculas', async () => {
      const cadastrar = new CadastrarClienteUseCase(repositorio, hasher);
      await cadastrar.executar({
        nome: 'Maria',
        email: 'maria@email.com.br',
        senha: 'Cuscuz@2026',
      });

      await expect(
        cadastrar.executar({
          nome: 'Outra Maria',
          email: 'MARIA@email.com.br',
          senha: 'Cuscuz@2026',
        }),
      ).rejects.toBeInstanceOf(EmailJaCadastrado);
    });
  });

  describe('CadastrarFuncionarioUseCase', () => {
    const atendente = {
      nome: 'José',
      perfil: 'ATENDENTE' as const,
      unidadeId: UNIDADE_RECIFE,
      senha: 'Inicial@2026',
    };

    it('GERENTE cadastra ATENDENTE na própria unidade com a matrícula gerada', async () => {
      const funcionario = await cadastrarFuncionario(['0042']).executar(
        gerenteRecife,
        atendente,
      );

      expect(funcionario).toMatchObject({
        matricula: '0042',
        perfil: 'ATENDENTE',
        unidadeId: UNIDADE_RECIFE,
        email: null,
        senhaHash: 'hash:Inicial@2026',
      });
    });

    it('GERENTE não cadastra outro GERENTE', async () => {
      await expect(
        cadastrarFuncionario(['0042']).executar(gerenteRecife, {
          ...atendente,
          perfil: 'GERENTE',
        }),
      ).rejects.toBeInstanceOf(AcessoNegado);
    });

    it('gera outra matrícula quando a sorteada já existe', async () => {
      const cadastrar = cadastrarFuncionario(['0042', '0042', '0043']);

      await cadastrar.executar(gerenteRecife, atendente);
      const segundo = await cadastrar.executar(gerenteRecife, atendente);

      expect(segundo.matricula).toBe('0043');
    });
  });

  describe('Troca e redefinição de senha', () => {
    let cliente: Usuario;
    let atendente: Usuario;

    beforeEach(async () => {
      cliente = await repositorio.salvar(
        Usuario.criarCliente({
          nome: 'Maria',
          email: 'maria@email.com.br',
          senhaHash: 'hash:Cuscuz@2026',
        }),
      );
      atendente = await repositorio.salvar(
        Usuario.criarFuncionario({
          nome: 'Ana',
          matricula: '1002',
          perfil: 'ATENDENTE',
          unidadeId: UNIDADE_RECIFE,
          senhaHash: 'hash:Inicial@2026',
        }),
      );
    });

    it('troca a própria senha quando a senha atual confere', async () => {
      const trocar = new TrocarPropriaSenhaUseCase(
        repositorio,
        buscarUsuario,
        hasher,
      );

      await trocar.executar(
        atendente.paraAutenticado(),
        'Inicial@2026',
        'Nova@2026',
      );

      expect((await buscarUsuario.executar(atendente.id!)).senhaHash).toBe(
        'hash:Nova@2026',
      );
    });

    it('recusa a troca com SenhaAtualIncorreta', async () => {
      const trocar = new TrocarPropriaSenhaUseCase(
        repositorio,
        buscarUsuario,
        hasher,
      );

      await expect(
        trocar.executar(cliente.paraAutenticado(), 'errada', 'Nova@2026'),
      ).rejects.toBeInstanceOf(SenhaAtualIncorreta);
      expect((await buscarUsuario.executar(cliente.id!)).senhaHash).toBe(
        'hash:Cuscuz@2026',
      );
    });

    it('GERENTE não redefine a senha de um cliente', async () => {
      const redefinir = new RedefinirSenhaUseCase(
        repositorio,
        buscarUsuario,
        hasher,
      );

      await expect(
        redefinir.executar(gerenteRecife, cliente.id!, 'Nova@2026'),
      ).rejects.toBeInstanceOf(AcessoNegado);
    });
  });
});
