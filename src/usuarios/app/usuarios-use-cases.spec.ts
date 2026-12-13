import { calcularDeslocamento, Paginacao } from '../../shared/app/paginacao';
import { AcessoNegado } from '../../shared/domain/acesso-negado.error';
import { UsuarioAutenticado } from '../../shared/domain/usuario-autenticado';
import { BuscarUnidadeUseCase } from '../../unidades/app/buscar-unidade.use-case';
import { Unidade } from '../../unidades/domain/unidade';
import { UnidadeNaoEncontrada } from '../../unidades/domain/unidade-nao-encontrada.error';
import { EmailJaCadastrado } from '../domain/email-ja-cadastrado.error';
import { FuncionarioNaoEncontrado } from '../domain/funcionario-nao-encontrado.error';
import { GeradorMatricula } from '../domain/gerador-matricula';
import { MatriculaIndisponivel } from '../domain/matricula-indisponivel.error';
import { MatriculaJaCadastrada } from '../domain/matricula-ja-cadastrada.error';
import { PasswordHasher } from '../domain/password-hasher';
import { SenhaAtualIncorreta } from '../domain/senha-atual-incorreta.error';
import { Usuario } from '../domain/usuario';
import { UsuarioNaoEncontrado } from '../domain/usuario-nao-encontrado.error';
import {
  FiltroFuncionarios,
  PaginaUsuarios,
  UsuarioRepository,
} from '../domain/usuario.repository';
import { AlterarAtivoFuncionarioUseCase } from './alterar-ativo-funcionario.use-case';
import { BuscarUsuarioUseCase } from './buscar-usuario.use-case';
import { CadastrarClienteUseCase } from './cadastrar-cliente.use-case';
import {
  CadastrarFuncionarioUseCase,
  TENTATIVAS_GERAR_MATRICULA,
} from './cadastrar-funcionario.use-case';
import { ListarFuncionariosUseCase } from './listar-funcionarios.use-case';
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

  listarFuncionarios(
    filtro: FiltroFuncionarios,
    paginacao: Paginacao,
  ): Promise<PaginaUsuarios> {
    const perfis: readonly string[] = filtro.perfis;
    const filtrados = [...this.registros.values()].filter(
      (usuario) =>
        perfis.includes(usuario.perfil) &&
        (filtro.unidadeId === undefined ||
          usuario.unidadeId === filtro.unidadeId) &&
        (filtro.ativo === undefined || usuario.ativo === filtro.ativo),
    );
    const inicio = calcularDeslocamento(paginacao);

    return Promise.resolve({
      itens: filtrados.slice(inicio, inicio + paginacao.limite),
      total: filtrados.length,
    });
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
const UNIDADE_FORTALEZA = 2;

function buscarUnidadeFalso(): BuscarUnidadeUseCase {
  const existentes = [UNIDADE_RECIFE, UNIDADE_FORTALEZA];

  return {
    executar: (id: number) =>
      existentes.includes(id)
        ? Promise.resolve({ id } as Unidade)
        : Promise.reject(new UnidadeNaoEncontrada(id)),
  } as BuscarUnidadeUseCase;
}

const admin: UsuarioAutenticado = { id: 100, perfil: 'ADMIN', unidadeId: null };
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
    const permitidos = [
      { ator: admin, perfil: 'GERENTE' as const, unidadeId: UNIDADE_FORTALEZA },
      { ator: admin, perfil: 'COZINHA' as const, unidadeId: UNIDADE_RECIFE },
      {
        ator: gerenteRecife,
        perfil: 'ATENDENTE' as const,
        unidadeId: UNIDADE_RECIFE,
      },
      {
        ator: gerenteRecife,
        perfil: 'COZINHA' as const,
        unidadeId: UNIDADE_RECIFE,
      },
    ];

    const proibidos = [
      {
        ator: gerenteRecife,
        perfil: 'GERENTE' as const,
        unidadeId: UNIDADE_RECIFE,
      },
      {
        ator: gerenteRecife,
        perfil: 'ATENDENTE' as const,
        unidadeId: UNIDADE_FORTALEZA,
      },
      {
        ator: {
          id: 102,
          perfil: 'ATENDENTE' as const,
          unidadeId: UNIDADE_RECIFE,
        },
        perfil: 'COZINHA' as const,
        unidadeId: UNIDADE_RECIFE,
      },
    ];

    for (const { ator, perfil, unidadeId } of permitidos) {
      it(`${ator.perfil} cadastra ${perfil} na unidade ${unidadeId} com a matrícula gerada`, async () => {
        const funcionario = await cadastrarFuncionario(['0042']).executar(
          ator,
          { nome: 'José', perfil, unidadeId, senha: 'Inicial@2026' },
        );

        expect(funcionario).toMatchObject({
          matricula: '0042',
          perfil,
          unidadeId,
          email: null,
          ativo: true,
          senhaHash: 'hash:Inicial@2026',
        });
      });
    }

    for (const { ator, perfil, unidadeId } of proibidos) {
      it(`${ator.perfil} não cadastra ${perfil} na unidade ${unidadeId}`, async () => {
        await expect(
          cadastrarFuncionario(['0042']).executar(ator, {
            nome: 'José',
            perfil,
            unidadeId,
            senha: 'Inicial@2026',
          }),
        ).rejects.toBeInstanceOf(AcessoNegado);
      });
    }

    it('responde UnidadeNaoEncontrada para unidade inexistente', async () => {
      await expect(
        cadastrarFuncionario(['0042']).executar(admin, {
          nome: 'José',
          perfil: 'ATENDENTE',
          unidadeId: 99,
          senha: 'Inicial@2026',
        }),
      ).rejects.toBeInstanceOf(UnidadeNaoEncontrada);
    });

    it('gera outra matrícula quando a sorteada já existe', async () => {
      const dados = {
        nome: 'José',
        perfil: 'ATENDENTE' as const,
        unidadeId: UNIDADE_RECIFE,
        senha: 'Inicial@2026',
      };
      const cadastrar = cadastrarFuncionario(['0042', '0042', '0043']);

      await cadastrar.executar(admin, dados);
      const segundo = await cadastrar.executar(admin, dados);

      expect(segundo.matricula).toBe('0043');
    });

    it('desiste com MatriculaIndisponivel depois de todas as tentativas', async () => {
      const dados = {
        nome: 'José',
        perfil: 'ATENDENTE' as const,
        unidadeId: UNIDADE_RECIFE,
        senha: 'Inicial@2026',
      };
      const cadastrar = cadastrarFuncionario(
        Array<string>(TENTATIVAS_GERAR_MATRICULA + 1).fill('0042'),
      );
      await cadastrar.executar(admin, dados);

      await expect(cadastrar.executar(admin, dados)).rejects.toBeInstanceOf(
        MatriculaIndisponivel,
      );
    });
  });

  describe('ListarFuncionariosUseCase e AlterarAtivoFuncionarioUseCase', () => {
    let ids: Record<string, number>;

    beforeEach(async () => {
      const cadastrar = cadastrarFuncionario(['1001', '1002', '1003', '2001']);
      const novo = async (
        perfil: 'ATENDENTE' | 'COZINHA' | 'GERENTE',
        unidadeId: number,
      ) =>
        (
          await cadastrar.executar(admin, {
            nome: perfil,
            perfil,
            unidadeId,
            senha: 'Inicial@2026',
          })
        ).id!;

      ids = {
        gerenteRecife: await novo('GERENTE', UNIDADE_RECIFE),
        atendenteRecife: await novo('ATENDENTE', UNIDADE_RECIFE),
        cozinhaRecife: await novo('COZINHA', UNIDADE_RECIFE),
        atendenteFortaleza: await novo('ATENDENTE', UNIDADE_FORTALEZA),
      };
      await repositorio.salvar(
        Usuario.criarCliente({
          nome: 'Cliente',
          email: 'c@email.com.br',
          senhaHash: 'h',
        }),
      );
    });

    const paginacao = { pagina: 1, limite: 20 };

    it('ADMIN lista os funcionários de toda a rede, sem clientes', async () => {
      const listar = new ListarFuncionariosUseCase(repositorio);

      const resultado = await listar.executar(admin, {}, paginacao);

      expect(resultado.total).toBe(4);
      expect(resultado.itens.every((usuario) => usuario.ehFuncionario())).toBe(
        true,
      );
    });

    it('GERENTE lista só ATENDENTE e COZINHA da própria unidade', async () => {
      const listar = new ListarFuncionariosUseCase(repositorio);

      const resultado = await listar.executar(gerenteRecife, {}, paginacao);

      expect(resultado.itens.map((usuario) => usuario.id)).toEqual([
        ids.atendenteRecife,
        ids.cozinhaRecife,
      ]);
    });

    const filtrosProibidosAoGerente = [
      { descricao: 'outra unidade', filtro: { unidadeId: UNIDADE_FORTALEZA } },
      { descricao: 'o perfil GERENTE', filtro: { perfil: 'GERENTE' as const } },
    ];

    for (const { descricao, filtro } of filtrosProibidosAoGerente) {
      it(`GERENTE não lista ${descricao}`, async () => {
        const listar = new ListarFuncionariosUseCase(repositorio);

        await expect(
          listar.executar(gerenteRecife, filtro, paginacao),
        ).rejects.toBeInstanceOf(AcessoNegado);
      });
    }

    it('ADMIN desativa um GERENTE; GERENTE desativa e reativa atendente da própria unidade', async () => {
      const alterarAtivo = new AlterarAtivoFuncionarioUseCase(repositorio);

      await expect(
        alterarAtivo.executar(admin, ids.gerenteRecife, false),
      ).resolves.toMatchObject({ ativo: false });
      await expect(
        alterarAtivo.executar(gerenteRecife, ids.atendenteRecife, false),
      ).resolves.toMatchObject({ ativo: false });
      await expect(
        alterarAtivo.executar(gerenteRecife, ids.atendenteRecife, true),
      ).resolves.toMatchObject({ ativo: true });
    });

    it('GERENTE não altera funcionário de outra unidade', async () => {
      const alterarAtivo = new AlterarAtivoFuncionarioUseCase(repositorio);

      await expect(
        alterarAtivo.executar(gerenteRecife, ids.atendenteFortaleza, false),
      ).rejects.toBeInstanceOf(AcessoNegado);
    });

    const alvosQueNaoSaoFuncionarios = [
      { descricao: 'um cliente', id: 5 },
      { descricao: 'um id inexistente', id: 999 },
    ];

    for (const { descricao, id } of alvosQueNaoSaoFuncionarios) {
      it(`responde FuncionarioNaoEncontrado para ${descricao}`, async () => {
        const alterarAtivo = new AlterarAtivoFuncionarioUseCase(repositorio);

        await expect(
          alterarAtivo.executar(admin, id, false),
        ).rejects.toBeInstanceOf(FuncionarioNaoEncontrado);
      });
    }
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

    it('ADMIN redefine a senha de um cliente; GERENTE a de um atendente da unidade', async () => {
      const redefinir = new RedefinirSenhaUseCase(
        repositorio,
        buscarUsuario,
        hasher,
      );

      await redefinir.executar(admin, cliente.id!, 'PeloAdmin@2026');
      await redefinir.executar(
        gerenteRecife,
        atendente.id!,
        'PeloGerente@2026',
      );

      expect((await buscarUsuario.executar(cliente.id!)).senhaHash).toBe(
        'hash:PeloAdmin@2026',
      );
      expect((await buscarUsuario.executar(atendente.id!)).senhaHash).toBe(
        'hash:PeloGerente@2026',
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

    it('responde UsuarioNaoEncontrado para id inexistente', async () => {
      const redefinir = new RedefinirSenhaUseCase(
        repositorio,
        buscarUsuario,
        hasher,
      );

      await expect(
        redefinir.executar(admin, 999, 'Nova@2026'),
      ).rejects.toBeInstanceOf(UsuarioNaoEncontrado);
    });
  });
});
