import { randomUUID } from 'node:crypto';
import { Inject, Injectable } from '@nestjs/common';
import { Pedido, StatusPedido } from '../../pedidos/domain/pedido';
import { PedidoNaoEncontrado } from '../../pedidos/domain/pedido-nao-encontrado.error';
import { PedidoRepository } from '../../pedidos/domain/pedido.repository';
import { Auditoria } from '../../shared/app/auditoria';
import { UnitOfWork } from '../../shared/app/unit-of-work';
import { UsuarioAutenticado } from '../../shared/domain/usuario-autenticado';
import { GatewayPagamento, GatewayDePagamentoTimeout, RespostaGateway } from '../domain/gateway-pagamento';
import { FormaPagamento, Pagamento } from '../domain/pagamento';
import { PagamentoRepository } from '../domain/pagamento.repository';
import { garantirPermissaoParaPagarPedido } from '../domain/permissoes-pagamento';
import { comTimeout } from './com-timeout';

export const TIMEOUT_GATEWAY_MS = Symbol('TIMEOUT_GATEWAY_MS');

export interface DadosSolicitacaoPagamento {
  pedidoId: number;
  formaPagamento: FormaPagamento;
}

export interface PagamentoSolicitado {
  pagamento: Pagamento;
  statusPedido: StatusPedido;
}

interface TentativaAberta {
  pagamento: Pagamento;
  retomada: boolean;
}

@Injectable()
export class SolicitarPagamentoUseCase {
  constructor(
    private readonly pagamentos: PagamentoRepository,
    private readonly pedidos: PedidoRepository,
    private readonly gateway: GatewayPagamento,
    private readonly unitOfWork: UnitOfWork,
    private readonly auditoria: Auditoria,
    @Inject(TIMEOUT_GATEWAY_MS) private readonly timeoutMs: number,
  ) {}

  async executar(ator: UsuarioAutenticado | null, dados: DadosSolicitacaoPagamento): Promise<PagamentoSolicitado> {
    const tentativa = await this.unitOfWork.execute(() => this.abrirTentativa(ator, dados));
    const resposta = await this.obterResposta(tentativa);

    return this.unitOfWork.execute(() => this.registrarResultado(ator, tentativa.pagamento, resposta));
  }

  private async abrirTentativa(
    ator: UsuarioAutenticado | null,
    dados: DadosSolicitacaoPagamento,
  ): Promise<TentativaAberta> {
    const pedido = await this.buscarPedidoComBloqueio(dados.pedidoId);

    garantirPermissaoParaPagarPedido(ator, pedido);
    pedido.garantirAguardandoPagamento();

    const ultimo = await this.pagamentos.buscarUltimoDoPedido(dados.pedidoId);

    if (ultimo?.estaPendente()) {
      return { pagamento: ultimo, retomada: true };
    }

    const pagamento = await this.pagamentos.salvar(
      Pagamento.criar({
        pedidoId: dados.pedidoId,
        tentativa: (ultimo?.tentativa ?? 0) + 1,
        chaveIdempotencia: randomUUID(),
        formaPagamento: dados.formaPagamento,
        valorEmCentavos: pedido.totalEmCentavos,
      }),
    );

    return { pagamento, retomada: false };
  }

  private async obterResposta({ pagamento, retomada }: TentativaAberta): Promise<RespostaGateway | null> {
    try {
      const existente = retomada
        ? await comTimeout(this.gateway.consultar(pagamento.chaveIdempotencia), this.timeoutMs)
        : null;

      return (
        existente ??
        (await comTimeout(
          this.gateway.cobrar({
            chaveIdempotencia: pagamento.chaveIdempotencia,
            valorEmCentavos: pagamento.valorEmCentavos,
            formaPagamento: pagamento.formaPagamento,
          }),
          this.timeoutMs,
        ))
      );
    } catch (erro) {
      if (erro instanceof GatewayDePagamentoTimeout) {
        return null;
      }

      throw erro;
    }
  }

  private async registrarResultado(
    ator: UsuarioAutenticado | null,
    tentativa: Pagamento,
    resposta: RespostaGateway | null,
  ): Promise<PagamentoSolicitado> {
    const pedido = await this.buscarPedidoComBloqueio(tentativa.pedidoId);
    const pagamento = (await this.pagamentos.buscarPorId(tentativa.id!))!;

    if (!resposta || !pagamento.estaPendente()) {
      return { pagamento, statusPedido: pedido.status };
    }

    pagamento.registrarResposta(resposta);
    const salvo = await this.pagamentos.salvar(pagamento);

    if (salvo.status === 'APROVADO') {
      pedido.aprovarPagamento();
      await this.salvarMudancaDeStatus(pedido);
      await this.auditoria.registrar({
        usuarioId: ator?.id ?? null,
        acao: 'STATUS_PEDIDO_ALTERADO',
        entidade: 'pedido',
        entidadeId: pedido.id!,
        dados: {
          statusAnterior: 'AGUARDANDO_PAGAMENTO',
          statusNovo: pedido.status,
          pagamentoId: salvo.id,
          tentativa: salvo.tentativa,
        },
      });
    }

    return { pagamento: salvo, statusPedido: pedido.status };
  }

  private async salvarMudancaDeStatus(pedido: Pedido): Promise<void> {
    await this.pedidos.salvar(pedido);
    await this.pedidos.registrarMudancaDeStatus({
      pedidoId: pedido.id!,
      statusAnterior: 'AGUARDANDO_PAGAMENTO',
      statusNovo: pedido.status,
      usuarioId: null,
    });
  }

  private async buscarPedidoComBloqueio(id: number): Promise<Pedido> {
    const pedido = await this.pedidos.buscarPorIdComBloqueio(id);

    if (!pedido) {
      throw new PedidoNaoEncontrado(id);
    }

    return pedido;
  }
}
