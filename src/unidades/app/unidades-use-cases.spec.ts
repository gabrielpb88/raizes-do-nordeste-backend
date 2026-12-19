import { AcessoNegado } from '../../shared/domain/acesso-negado.error';
import { UsuarioAutenticado } from '../../shared/domain/usuario-autenticado';
import { DadosCadastraisUnidade, Unidade } from '../domain/unidade';
import { UnidadeNaoEncontrada } from '../domain/unidade-nao-encontrada.error';
import {
  PaginaUnidades,
  UnidadeRepository,
} from '../domain/unidade.repository';
import { AlterarSituacaoUnidadeUseCase } from './alterar-situacao-unidade.use-case';
import { BuscarUnidadeUseCase } from './buscar-unidade.use-case';
import { CriarUnidadeUseCase } from './criar-unidade.use-case';

class UnidadeRepositoryEmMemoria extends UnidadeRepository {
  private readonly registros = new Map<number, Unidade>();
  private proximoId = 1;

  buscarPorId(id: number): Promise<Unidade | null> {
    return Promise.resolve(this.registros.get(id) ?? null);
  }

  listar(): Promise<PaginaUnidades> {
    return Promise.resolve({ itens: [], total: 0 });
  }

  salvar(unidade: Unidade): Promise<Unidade> {
    const salva = Unidade.restaurar({
      id: unidade.id ?? this.proximoId++,
      nome: unidade.nome,
      endereco: unidade.endereco,
      cidade: unidade.cidade,
      uf: unidade.uf,
      horarioFuncionamento: unidade.horarioFuncionamento,
      situacao: unidade.situacao,
      criadoEm: unidade.criadoEm ?? new Date(),
    });
    this.registros.set(salva.id!, salva);

    return Promise.resolve(salva);
  }
}

const admin: UsuarioAutenticado = { id: 1, perfil: 'ADMIN', unidadeId: null };

const dadosRecife: DadosCadastraisUnidade = {
  nome: 'Raízes do Nordeste - Boa Viagem',
  endereco: 'Av. Boa Viagem, 1000',
  cidade: 'Recife',
  uf: 'PE',
  horarioFuncionamento: 'Seg a Sáb 7h-20h',
};

const dadosFortaleza: DadosCadastraisUnidade = {
  nome: 'Raízes do Nordeste - Aldeota',
  endereco: 'Rua Silva Paulet, 250',
  cidade: 'Fortaleza',
  uf: 'CE',
  horarioFuncionamento: 'Seg a Sex 7h-19h',
};

describe('Casos de uso de unidades', () => {
  let repositorio: UnidadeRepositoryEmMemoria;
  let buscar: BuscarUnidadeUseCase;
  let criar: CriarUnidadeUseCase;
  let alterarSituacao: AlterarSituacaoUnidadeUseCase;

  beforeEach(() => {
    repositorio = new UnidadeRepositoryEmMemoria();
    buscar = new BuscarUnidadeUseCase(repositorio);
    criar = new CriarUnidadeUseCase(repositorio);
    alterarSituacao = new AlterarSituacaoUnidadeUseCase(repositorio, buscar);
  });

  it('cria a unidade FECHADA e devolve o id gerado', async () => {
    const unidade = await criar.executar(dadosRecife);

    expect(unidade.id).toBe(1);
    expect(unidade.situacao).toBe('FECHADA');
    expect(unidade.criadoEm).toBeInstanceOf(Date);
  });

  it('lança UnidadeNaoEncontrada para id inexistente', async () => {
    await expect(
      alterarSituacao.executar(admin, 99, 'ABERTA'),
    ).rejects.toBeInstanceOf(UnidadeNaoEncontrada);
  });

  it('permite ao GERENTE abrir e fechar só a própria unidade (RN12)', async () => {
    const propria = await criar.executar(dadosRecife);
    const outra = await criar.executar(dadosFortaleza);
    const gerente: UsuarioAutenticado = {
      id: 2,
      perfil: 'GERENTE',
      unidadeId: propria.id!,
    };

    await expect(
      alterarSituacao.executar(gerente, propria.id!, 'ABERTA'),
    ).resolves.toMatchObject({ situacao: 'ABERTA' });
    await expect(
      alterarSituacao.executar(gerente, outra.id!, 'ABERTA'),
    ).rejects.toBeInstanceOf(AcessoNegado);
    expect((await buscar.executar(outra.id!)).situacao).toBe('FECHADA');
  });

  it('recusa ATENDENTE alterando a situação, mesmo da própria unidade', async () => {
    const propria = await criar.executar(dadosRecife);
    const atendente: UsuarioAutenticado = {
      id: 3,
      perfil: 'ATENDENTE',
      unidadeId: propria.id!,
    };

    await expect(
      alterarSituacao.executar(atendente, propria.id!, 'ABERTA'),
    ).rejects.toBeInstanceOf(AcessoNegado);
  });
});
