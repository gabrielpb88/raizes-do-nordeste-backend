import { EstoqueInsuficiente } from '../../estoque/domain/estoque-insuficiente.error';
import { EstoqueRepository } from '../../estoque/domain/estoque.repository';
import { MovimentacaoEstoque } from '../../estoque/domain/movimentacao-estoque';
import { ProgramaDeFidelidade } from '../../fidelidade/app/programa-de-fidelidade';
import { Auditoria, PaginaAuditoria } from '../../shared/app/auditoria';
import { UnitOfWork } from '../../shared/app/unit-of-work';
import { EventoAuditoria } from '../../shared/domain/registro-auditoria';
import { ResumoDeRegistros } from '../../shared/domain/resumo-de-registros';
import { UsuarioAutenticado } from '../../shared/domain/usuario-autenticado';
import { BuscarUnidadeUseCase } from '../../unidades/app/buscar-unidade.use-case';
import { Unidade } from '../../unidades/domain/unidade';
import { UnidadeFechada } from '../../unidades/domain/unidade-fechada.error';
import { MudancaDeStatus } from '../domain/mudanca-de-status';
import { Pedido } from '../domain/pedido';
import { PedidoRepository } from '../domain/pedido.repository';
import { ProdutoIndisponivel } from '../domain/produto-indisponivel.error';
import { ProdutoParaVenda } from '../domain/produto-para-venda';
import { ProdutoParaVendaRepository } from '../domain/produto-para-venda.repository';
import { CriarPedidoUseCase } from './criar-pedido.use-case';

class AuditoriaEmMemoria extends Auditoria {
  readonly eventos: EventoAuditoria[] = [];

  registrar(evento: EventoAuditoria): Promise<void> {
    this.eventos.push(evento);

    return Promise.resolve();
  }

  listar(): Promise<PaginaAuditoria> {
    return Promise.resolve({ itens: [], total: 0 });
  }
}

class PedidoRepositoryEmMemoria extends PedidoRepository {
  readonly pedidos: Pedido[] = [];
  readonly mudancas: MudancaDeStatus[] = [];

  buscarPorId(id: number): Promise<Pedido | null> {
    return Promise.resolve(this.pedidos.find((pedido) => pedido.id === id) ?? null);
  }

  buscarPorIdComBloqueio(id: number): Promise<Pedido | null> {
    return this.buscarPorId(id);
  }

  listar() {
    return Promise.resolve({ itens: [], total: 0 });
  }

  listarHistoricoDeStatus() {
    return Promise.resolve([]);
  }

  salvar(pedido: Pedido): Promise<Pedido> {
    const salvo = Pedido.restaurar({
      id: this.pedidos.length + 1,
      unidadeId: pedido.unidadeId,
      canalPedido: pedido.canalPedido,
      clienteId: pedido.clienteId,
      registradoPorId: pedido.registradoPorId,
      itens: [...pedido.itens],
      status: pedido.status,
      subtotalEmCentavos: pedido.subtotalEmCentavos,
      descontoEmCentavos: pedido.descontoEmCentavos,
      totalEmCentavos: pedido.totalEmCentavos,
      pontosResgatados: 0,
      motivoCancelamento: null,
      canceladoEm: null,
      criadoEm: new Date(),
      atualizadoEm: new Date(),
    });
    this.pedidos.push(salvo);

    return Promise.resolve(salvo);
  }

  registrarMudancaDeStatus(mudanca: MudancaDeStatus): Promise<void> {
    this.mudancas.push(mudanca);

    return Promise.resolve();
  }

  possuiPedidoEmAndamento(): Promise<boolean> {
    return Promise.resolve(false);
  }

  resumirDoCliente(): Promise<ResumoDeRegistros> {
    return Promise.resolve({ total: 0, primeiroEm: null, ultimoEm: null });
  }
}

class ProdutoParaVendaRepositoryEmMemoria extends ProdutoParaVendaRepository {
  constructor(private readonly produtos: ProdutoParaVenda[]) {
    super();
  }

  buscarNaUnidade(_unidadeId: number, produtoIds: number[]): Promise<ProdutoParaVenda[]> {
    return Promise.resolve(this.produtos.filter((produto) => produtoIds.includes(produto.produtoId)));
  }
}

class EstoqueRepositoryEmMemoria extends EstoqueRepository {
  readonly movimentacoes: MovimentacaoEstoque[] = [];

  constructor(readonly saldos: Map<number, number>) {
    super();
  }

  somarAoSaldo(): Promise<number> {
    return Promise.reject(new Error('não usado'));
  }

  subtrairDoSaldo(_unidadeId: number, produtoId: number, quantidade: number): Promise<number | null> {
    const atual = this.saldos.get(produtoId) ?? 0;

    if (atual < quantidade) {
      return Promise.resolve(null);
    }

    this.saldos.set(produtoId, atual - quantidade);

    return Promise.resolve(atual - quantidade);
  }

  salvarMovimentacao(movimentacao: MovimentacaoEstoque): Promise<MovimentacaoEstoque> {
    this.movimentacoes.push(movimentacao);

    return Promise.resolve(movimentacao);
  }

  listarSaldos() {
    return Promise.resolve({ itens: [], total: 0 });
  }

  listarMovimentacoes() {
    return Promise.resolve({ itens: [], total: 0 });
  }
}

class UnitOfWorkImediata extends UnitOfWork {
  execute<T>(trabalho: () => Promise<T>): Promise<T> {
    return trabalho();
  }
}

const UNIDADE_ID = 1;
const CUSCUZ = 10;
const SUCO = 20;
const FORA_DO_CARDAPIO = 30;

const cliente: UsuarioAutenticado = { id: 7, perfil: 'CLIENTE', unidadeId: null };

function buscarUnidade(aberta: boolean): BuscarUnidadeUseCase {
  return {
    executar: () => Promise.resolve({ id: UNIDADE_ID, podeReceberPedidos: () => aberta } as Unidade),
  } as unknown as BuscarUnidadeUseCase;
}

describe('CriarPedidoUseCase', () => {
  let pedidos: PedidoRepositoryEmMemoria;
  let estoque: EstoqueRepositoryEmMemoria;
  let auditoria: AuditoriaEmMemoria;

  function criarUseCase(unidadeAberta = true): CriarPedidoUseCase {
    return new CriarPedidoUseCase(
      pedidos,
      new ProdutoParaVendaRepositoryEmMemoria([
        { produtoId: CUSCUZ, nome: 'Cuscuz', precoEmCentavos: 1490, disponivelNaUnidade: true },
        { produtoId: SUCO, nome: 'Suco', precoEmCentavos: 750, disponivelNaUnidade: true },
        { produtoId: FORA_DO_CARDAPIO, nome: 'Fora', precoEmCentavos: 500, disponivelNaUnidade: false },
      ]),
      estoque,
      new UnitOfWorkImediata(),
      buscarUnidade(unidadeAberta),
      auditoria,
      {} as ProgramaDeFidelidade,
    );
  }

  beforeEach(() => {
    pedidos = new PedidoRepositoryEmMemoria();
    auditoria = new AuditoriaEmMemoria();
    estoque = new EstoqueRepositoryEmMemoria(
      new Map([
        [CUSCUZ, 5],
        [SUCO, 1],
      ]),
    );
  });

  it('registra o pedido do cliente, o status inicial, a saída de estoque de cada item e a auditoria', async () => {
    const pedido = await criarUseCase().executar(cliente, {
      unidadeId: UNIDADE_ID,
      canalPedido: 'APP',
      itens: [
        { produtoId: SUCO, quantidade: 1 },
        { produtoId: CUSCUZ, quantidade: 2 },
      ],
    });

    expect(pedido).toMatchObject({ id: 1, clienteId: cliente.id, totalEmCentavos: 3730 });
    expect(pedidos.mudancas).toEqual([
      { pedidoId: 1, statusAnterior: null, statusNovo: 'AGUARDANDO_PAGAMENTO', usuarioId: cliente.id },
    ]);
    expect(estoque.movimentacoes.map((m) => [m.produtoId, m.tipo, m.quantidade, m.pedidoId])).toEqual([
      [CUSCUZ, 'SAIDA', 2, 1],
      [SUCO, 'SAIDA', 1, 1],
    ]);
    expect([...estoque.saldos.values()]).toEqual([3, 0]);
    expect(auditoria.eventos).toEqual([
      {
        usuarioId: cliente.id,
        acao: 'PEDIDO_CRIADO',
        entidade: 'pedido',
        entidadeId: 1,
        dados: {
          unidadeId: UNIDADE_ID,
          canalPedido: 'APP',
          itens: [
            { produtoId: CUSCUZ, quantidade: 2 },
            { produtoId: SUCO, quantidade: 1 },
          ],
          totalEmCentavos: 3730,
        },
      },
    ]);
  });

  const casosRecusados = [
    { descricao: 'unidade fechada', aberta: false, produtoId: CUSCUZ, quantidade: 1, erro: UnidadeFechada },
    {
      descricao: 'produto fora do cardápio',
      aberta: true,
      produtoId: FORA_DO_CARDAPIO,
      quantidade: 1,
      erro: ProdutoIndisponivel,
    },
    { descricao: 'saldo insuficiente', aberta: true, produtoId: SUCO, quantidade: 2, erro: EstoqueInsuficiente },
  ];

  for (const caso of casosRecusados) {
    it(`recusa o pedido com ${caso.descricao}`, async () => {
      await expect(
        criarUseCase(caso.aberta).executar(cliente, {
          unidadeId: UNIDADE_ID,
          canalPedido: 'APP',
          itens: [{ produtoId: caso.produtoId, quantidade: caso.quantidade }],
        }),
      ).rejects.toThrow(caso.erro);
      expect(estoque.movimentacoes).toHaveLength(0);
    });
  }
});
