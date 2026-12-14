import { calcularDeslocamento, Paginacao } from '../../shared/app/paginacao';
import { AcessoNegado } from '../../shared/domain/acesso-negado.error';
import { UsuarioAutenticado } from '../../shared/domain/usuario-autenticado';
import { DadosCadastraisUnidade, Unidade } from '../domain/unidade';
import { UnidadeNaoEncontrada } from '../domain/unidade-nao-encontrada.error';
import {
  FiltroUnidades,
  PaginaUnidades,
  UnidadeRepository,
} from '../domain/unidade.repository';
import { AlterarSituacaoUnidadeUseCase } from './alterar-situacao-unidade.use-case';
import { BuscarUnidadeUseCase } from './buscar-unidade.use-case';
import { CriarUnidadeUseCase } from './criar-unidade.use-case';
import { ListarUnidadesUseCase } from './listar-unidades.use-case';
import { SubstituirUnidadeUseCase } from './substituir-unidade.use-case';

class UnidadeRepositoryEmMemoria extends UnidadeRepository {
  private readonly registros = new Map<number, Unidade>();
  private proximoId = 1;

  buscarPorId(id: number): Promise<Unidade | null> {
    return Promise.resolve(this.registros.get(id) ?? null);
  }

  listar(
    filtro: FiltroUnidades,
    paginacao: Paginacao,
  ): Promise<PaginaUnidades> {
    const filtradas = [...this.registros.values()].filter(
      (unidade) =>
        (!filtro.situacao || unidade.situacao === filtro.situacao) &&
        (!filtro.cidade ||
          unidade.cidade.toLowerCase() === filtro.cidade.toLowerCase()),
    );
    const inicio = calcularDeslocamento(paginacao);

    return Promise.resolve({
      itens: filtradas.slice(inicio, inicio + paginacao.limite),
      total: filtradas.length,
    });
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
  let listar: ListarUnidadesUseCase;
  let criar: CriarUnidadeUseCase;
  let substituir: SubstituirUnidadeUseCase;
  let alterarSituacao: AlterarSituacaoUnidadeUseCase;

  beforeEach(() => {
    repositorio = new UnidadeRepositoryEmMemoria();
    buscar = new BuscarUnidadeUseCase(repositorio);
    listar = new ListarUnidadesUseCase(repositorio);
    criar = new CriarUnidadeUseCase(repositorio);
    substituir = new SubstituirUnidadeUseCase(repositorio, buscar);
    alterarSituacao = new AlterarSituacaoUnidadeUseCase(repositorio, buscar);
  });

  it('cria a unidade FECHADA e devolve o id gerado', async () => {
    const unidade = await criar.executar(dadosRecife);

    expect(unidade.id).toBe(1);
    expect(unidade.situacao).toBe('FECHADA');
    expect(unidade.criadoEm).toBeInstanceOf(Date);
  });

  it('busca uma unidade existente', async () => {
    const criada = await criar.executar(dadosRecife);

    await expect(buscar.executar(criada.id!)).resolves.toMatchObject({
      id: criada.id,
      nome: dadosRecife.nome,
    });
  });

  it('lança UnidadeNaoEncontrada para id inexistente', async () => {
    const erro = await buscar.executar(99).catch((e: unknown) => e);

    expect(erro).toBeInstanceOf(UnidadeNaoEncontrada);
    expect(erro).toMatchObject({
      codigo: 'UNIDADE_NAO_ENCONTRADA',
      tipo: 'NAO_ENCONTRADO',
      message: 'Unidade 99 não encontrada.',
    });
  });

  it('lista com filtros e paginação', async () => {
    await criar.executar(dadosRecife);
    await criar.executar(dadosFortaleza);
    await criar.executar({
      ...dadosRecife,
      nome: 'Raízes do Nordeste - Casa Forte',
    });
    await alterarSituacao.executar(admin, 1, 'ABERTA');

    const recife = await listar.executar(
      { cidade: 'recife' },
      { pagina: 1, limite: 1 },
    );
    expect(recife).toMatchObject({
      pagina: 1,
      limite: 1,
      total: 2,
      totalPaginas: 2,
    });
    expect(recife.itens).toHaveLength(1);

    const abertas = await listar.executar(
      { situacao: 'ABERTA' },
      { pagina: 1, limite: 20 },
    );
    expect(abertas.itens.map((unidade) => unidade.id)).toEqual([1]);
  });

  it('substitui os dados cadastrais mantendo a situação', async () => {
    const criada = await criar.executar(dadosRecife);
    await alterarSituacao.executar(admin, criada.id!, 'ABERTA');

    const alterada = await substituir.executar(criada.id!, dadosFortaleza);

    expect(alterada).toMatchObject({
      id: criada.id,
      nome: dadosFortaleza.nome,
      cidade: 'Fortaleza',
      uf: 'CE',
      situacao: 'ABERTA',
    });
  });

  it('altera a situação da unidade', async () => {
    const criada = await criar.executar(dadosRecife);

    const aberta = await alterarSituacao.executar(admin, criada.id!, 'ABERTA');
    expect(aberta.situacao).toBe('ABERTA');
    expect(aberta.podeReceberPedidos()).toBe(true);

    const fechada = await alterarSituacao.executar(
      admin,
      criada.id!,
      'FECHADA',
    );
    expect(fechada.situacao).toBe('FECHADA');
  });

  it('não substitui nem altera a situação de unidade inexistente', async () => {
    await expect(substituir.executar(5, dadosRecife)).rejects.toBeInstanceOf(
      UnidadeNaoEncontrada,
    );
    await expect(
      alterarSituacao.executar(admin, 5, 'ABERTA'),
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
