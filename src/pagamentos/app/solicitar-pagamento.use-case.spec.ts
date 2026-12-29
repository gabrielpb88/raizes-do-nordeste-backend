import { ProgramaDeFidelidade } from '../../fidelidade/app/programa-de-fidelidade';
import { MudancaDeStatus } from '../../pedidos/domain/mudanca-de-status';
import { Pedido, PropriedadesPedido } from '../../pedidos/domain/pedido';
import { PedidoNaoAguardaPagamento } from '../../pedidos/domain/pedido-nao-aguarda-pagamento.error';
import { PedidoRepository } from '../../pedidos/domain/pedido.repository';
import { Auditoria, PaginaAuditoria } from '../../shared/app/auditoria';
import { UnitOfWork } from '../../shared/app/unit-of-work';
import { EventoAuditoria } from '../../shared/domain/registro-auditoria';
import { ResumoDeRegistros } from '../../shared/domain/resumo-de-registros';
import { UsuarioAutenticado } from '../../shared/domain/usuario-autenticado';
import { Cobranca, GatewayPagamento, RespostaEstorno, RespostaGateway } from '../domain/gateway-pagamento';
import { Pagamento } from '../domain/pagamento';
import { PagamentoRepository } from '../domain/pagamento.repository';
import { SolicitarPagamentoUseCase } from './solicitar-pagamento.use-case';

const PEDIDO_ID = 1;

const cliente: UsuarioAutenticado = { id: 7, perfil: 'CLIENTE', unidadeId: null };

const dadosDoPedido: PropriedadesPedido = {
  id: PEDIDO_ID,
  unidadeId: 1,
  canalPedido: 'APP',
  clienteId: cliente.id,
  registradoPorId: cliente.id,
  itens: [],
  status: 'AGUARDANDO_PAGAMENTO',
  subtotalEmCentavos: 2980,
  descontoEmCentavos: 0,
  totalEmCentavos: 2980,
  pontosResgatados: 0,
  motivoCancelamento: null,
  canceladoEm: null,
  criadoEm: new Date(),
  atualizadoEm: new Date(),
};

class PedidoRepositoryEmMemoria extends PedidoRepository {
  readonly pedido = Pedido.restaurar(dadosDoPedido);
  readonly mudancas: MudancaDeStatus[] = [];

  buscarPorId(id: number): Promise<Pedido | null> {
    return Promise.resolve(id === PEDIDO_ID ? this.pedido : null);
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
    return Promise.resolve(pedido);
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

class PagamentoRepositoryEmMemoria extends PagamentoRepository {
  readonly pagamentos: Pagamento[] = [];

  buscarPorId(id: number): Promise<Pagamento | null> {
    return Promise.resolve(this.pagamentos.find((pagamento) => pagamento.id === id) ?? null);
  }

  buscarUltimoDoPedido(): Promise<Pagamento | null> {
    return Promise.resolve(this.pagamentos.at(-1) ?? null);
  }

  salvar(pagamento: Pagamento): Promise<Pagamento> {
    if (pagamento.id) {
      return Promise.resolve(pagamento);
    }

    const salvo = Pagamento.restaurar({
      id: this.pagamentos.length + 1,
      pedidoId: pagamento.pedidoId,
      tentativa: pagamento.tentativa,
      chaveIdempotencia: pagamento.chaveIdempotencia,
      formaPagamento: pagamento.formaPagamento,
      valorEmCentavos: pagamento.valorEmCentavos,
      status: pagamento.status,
      idTransacaoExterna: null,
      payloadResposta: null,
      criadoEm: new Date(),
    });
    this.pagamentos.push(salvo);

    return Promise.resolve(salvo);
  }
}

type ResultadoFalso = RespostaGateway['status'] | 'SEM_RESPOSTA';

class GatewayFalso extends GatewayPagamento {
  readonly cobrancas: Cobranca[] = [];
  readonly consultas: string[] = [];
  transacaoEncontrada: RespostaGateway | null = null;
  proximosResultados: ResultadoFalso[] = [];

  consultar(chaveIdempotencia: string): Promise<RespostaGateway | null> {
    this.consultas.push(chaveIdempotencia);

    return Promise.resolve(this.transacaoEncontrada);
  }

  cobrar(cobranca: Cobranca): Promise<RespostaGateway> {
    this.cobrancas.push(cobranca);
    const resultado = this.proximosResultados.shift() ?? 'APROVADO';

    return resultado === 'SEM_RESPOSTA'
      ? new Promise<RespostaGateway>(() => {})
      : Promise.resolve({ status: resultado, idTransacaoExterna: 'transacao', payload: {} });
  }

  estornar(): Promise<RespostaEstorno> {
    return Promise.resolve({ idEstorno: 'estorno', payload: {} });
  }
}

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

class UnitOfWorkImediata extends UnitOfWork {
  execute<T>(trabalho: () => Promise<T>): Promise<T> {
    return trabalho();
  }
}

describe('SolicitarPagamentoUseCase', () => {
  let pedidos: PedidoRepositoryEmMemoria;
  let pagamentos: PagamentoRepositoryEmMemoria;
  let gateway: GatewayFalso;
  let auditoria: AuditoriaEmMemoria;
  let useCase: SolicitarPagamentoUseCase;

  function solicitar(pedidoId = PEDIDO_ID) {
    return useCase.executar(cliente, { pedidoId, formaPagamento: 'PIX' });
  }

  beforeEach(() => {
    pedidos = new PedidoRepositoryEmMemoria();
    pagamentos = new PagamentoRepositoryEmMemoria();
    gateway = new GatewayFalso();
    auditoria = new AuditoriaEmMemoria();
    useCase = new SolicitarPagamentoUseCase(
      pagamentos,
      pedidos,
      gateway,
      new UnitOfWorkImediata(),
      auditoria,
      { creditar: () => Promise.resolve(0) } as unknown as ProgramaDeFidelidade,
      20,
    );
  });

  it('aprovação muda o pedido para PAGAMENTO_APROVADO, é auditada em nome de quem pagou e impede novo pagamento', async () => {
    const { pagamento, statusPedido } = await solicitar();

    expect(pagamento).toMatchObject({ status: 'APROVADO', tentativa: 1, valorEmCentavos: 2980 });
    expect(statusPedido).toBe('PAGAMENTO_APROVADO');
    expect(pedidos.mudancas).toEqual([
      {
        pedidoId: PEDIDO_ID,
        statusAnterior: 'AGUARDANDO_PAGAMENTO',
        statusNovo: 'PAGAMENTO_APROVADO',
        usuarioId: null,
      },
    ]);
    expect(auditoria.eventos).toEqual([
      {
        usuarioId: cliente.id,
        acao: 'STATUS_PEDIDO_ALTERADO',
        entidade: 'pedido',
        entidadeId: PEDIDO_ID,
        dados: {
          statusAnterior: 'AGUARDANDO_PAGAMENTO',
          statusNovo: 'PAGAMENTO_APROVADO',
          pagamentoId: pagamento.id,
          tentativa: 1,
        },
      },
    ]);
    await expect(solicitar()).rejects.toThrow(PedidoNaoAguardaPagamento);
    expect(gateway.cobrancas).toHaveLength(1);
  });

  it('a recusa mantém o pedido aguardando pagamento, sem limite de tentativas', async () => {
    gateway.proximosResultados = ['RECUSADO', 'RECUSADO', 'RECUSADO', 'RECUSADO', 'RECUSADO', 'RECUSADO'];

    for (let tentativa = 1; tentativa <= 6; tentativa++) {
      expect(await solicitar()).toMatchObject({
        pagamento: { status: 'RECUSADO', tentativa },
        statusPedido: 'AGUARDANDO_PAGAMENTO',
      });
    }

    const { pagamento, statusPedido } = await solicitar();

    expect(pagamento).toMatchObject({ status: 'APROVADO', tentativa: 7 });
    expect(statusPedido).toBe('PAGAMENTO_APROVADO');
    expect(pedidos.mudancas).toHaveLength(1);
    expect(new Set(gateway.cobrancas.map((cobranca) => cobranca.chaveIdempotencia)).size).toBe(7);
  });

  it('sem resposta, consulta a transação existente em vez de cobrar de novo (RN08)', async () => {
    gateway.proximosResultados = ['SEM_RESPOSTA'];
    const pendente = await solicitar();
    expect(pendente).toMatchObject({ pagamento: { status: 'PENDENTE' }, statusPedido: 'AGUARDANDO_PAGAMENTO' });

    gateway.transacaoEncontrada = { status: 'APROVADO', idTransacaoExterna: 'transacao', payload: {} };
    gateway.proximosResultados = ['RECUSADO'];
    const { pagamento } = await solicitar();

    expect(pagamento).toMatchObject({ status: 'APROVADO', tentativa: 1 });
    expect(gateway.consultas).toEqual([pagamento.chaveIdempotencia]);
    expect(gateway.cobrancas).toHaveLength(1);
  });

  it('se a transação não existe no gateway, cobra de novo com a mesma chave e a mesma tentativa', async () => {
    gateway.proximosResultados = ['SEM_RESPOSTA', 'RECUSADO'];
    await solicitar();
    const { pagamento } = await solicitar();

    expect(pagamento).toMatchObject({ status: 'RECUSADO', tentativa: 1 });
    expect(gateway.cobrancas.map((cobranca) => cobranca.chaveIdempotencia)).toEqual([
      pagamento.chaveIdempotencia,
      pagamento.chaveIdempotencia,
    ]);
  });
});
