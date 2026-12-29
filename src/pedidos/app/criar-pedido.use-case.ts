import { Injectable } from '@nestjs/common';
import { EstoqueInsuficiente } from '../../estoque/domain/estoque-insuficiente.error';
import { EstoqueRepository } from '../../estoque/domain/estoque.repository';
import { EnumTipoMovimentacao, MovimentacaoEstoque } from '../../estoque/domain/movimentacao-estoque';
import { ProgramaDeFidelidade } from '../../fidelidade/app/programa-de-fidelidade';
import { ProdutoNaoEncontrado } from '../../produtos/domain/produto-nao-encontrado.error';
import { Auditoria } from '../../shared/app/auditoria';
import { UnitOfWork } from '../../shared/app/unit-of-work';
import { UsuarioAutenticado } from '../../shared/domain/usuario-autenticado';
import { BuscarUnidadeUseCase } from '../../unidades/app/buscar-unidade.use-case';
import { UnidadeFechada } from '../../unidades/domain/unidade-fechada.error';
import { ItemPedido } from '../domain/item-pedido';
import { EnumCanalPedido, EnumStatusPedido, Pedido } from '../domain/pedido';
import { PedidoRepository } from '../domain/pedido.repository';
import {
  clienteDoPedido,
  garantirPermissaoParaCriarPedido,
  garantirUsoDaFidelidadeNoPedido,
} from '../domain/permissoes-pedido';
import { ProdutoIndisponivel } from '../domain/produto-indisponivel.error';
import { ProdutoParaVenda } from '../domain/produto-para-venda';
import { ProdutoParaVendaRepository } from '../domain/produto-para-venda.repository';
import { EnumAcaoAuditoria, EnumEntidadeAuditada } from '../../shared/domain/registro-auditoria';

export interface ItemSolicitado {
  produtoId: number;
  quantidade: number;
}

export interface DadosPedidoSolicitado {
  unidadeId: number;
  canalPedido: EnumCanalPedido;
  itens: ItemSolicitado[];
  cpfCliente?: string | null;
  pontosResgatados?: number;
}

@Injectable()
export class CriarPedidoUseCase {
  constructor(
    private readonly pedidos: PedidoRepository,
    private readonly produtosParaVenda: ProdutoParaVendaRepository,
    private readonly estoque: EstoqueRepository,
    private readonly unitOfWork: UnitOfWork,
    private readonly buscarUnidade: BuscarUnidadeUseCase,
    private readonly auditoria: Auditoria,
    private readonly fidelidade: ProgramaDeFidelidade,
  ) {}

  async executar(ator: UsuarioAutenticado | null, dados: DadosPedidoSolicitado): Promise<Pedido> {
    const cpfCliente = dados.cpfCliente ?? null;
    const pontosResgatados = dados.pontosResgatados ?? 0;

    garantirPermissaoParaCriarPedido(ator, dados.canalPedido, dados.unidadeId);
    garantirUsoDaFidelidadeNoPedido(ator, dados.canalPedido, cpfCliente, pontosResgatados);

    const unidade = await this.buscarUnidade.executar(dados.unidadeId);

    if (!unidade.podeReceberPedidos()) {
      throw new UnidadeFechada(dados.unidadeId);
    }

    const produtos = await this.carregarProdutos(dados.unidadeId, dados.itens);
    const clienteId = cpfCliente ? await this.fidelidade.clientePeloCpf(cpfCliente) : clienteDoPedido(ator);

    const pedido = Pedido.criar({
      unidadeId: dados.unidadeId,
      canalPedido: dados.canalPedido,
      clienteId,
      registradoPorId: ator?.id ?? null,
      pontosResgatados,
      itens: dados.itens.map((item) => {
        const produto = produtos.get(item.produtoId)!;

        return ItemPedido.criar({
          produtoId: produto.produtoId,
          nome: produto.nome,
          quantidade: item.quantidade,
          precoUnitarioEmCentavos: produto.precoEmCentavos,
        });
      }),
    });

    return this.unitOfWork.execute(async () => {
      const salvo = await this.pedidos.salvar(pedido);

      await this.pedidos.registrarMudancaDeStatus({
        pedidoId: salvo.id!,
        statusAnterior: null,
        statusNovo: salvo.status,
        usuarioId: salvo.registradoPorId,
      });

      const itensEmOrdem = [...salvo.itens].sort((a, b) => a.produtoId - b.produtoId);

      for (const item of itensEmOrdem) {
        await this.baixarEstoque(salvo, item);
      }

      await this.auditoria.registrar({
        usuarioId: ator?.id ?? null,
        acao: EnumAcaoAuditoria.PEDIDO_CRIADO,
        entidade: EnumEntidadeAuditada.PEDIDO,
        entidadeId: salvo.id!,
        dados: {
          unidadeId: salvo.unidadeId,
          canalPedido: salvo.canalPedido,
          itens: itensEmOrdem.map((item) => ({ produtoId: item.produtoId, quantidade: item.quantidade })),
          totalEmCentavos: salvo.totalEmCentavos,
        },
      });

      if (salvo.pontosResgatados > 0) {
        await this.resgatarPontos(ator, salvo);
      }

      return salvo.totalEmCentavos === 0 ? this.aprovarSemCobranca(ator, salvo) : salvo;
    });
  }

  private async resgatarPontos(ator: UsuarioAutenticado | null, pedido: Pedido): Promise<void> {
    const movimento = await this.fidelidade.resgatar(pedido.clienteId!, pedido.id!, pedido.pontosResgatados);

    await this.auditoria.registrar({
      usuarioId: ator?.id ?? null,
      acao: EnumAcaoAuditoria.PONTOS_RESGATADOS,
      entidade: EnumEntidadeAuditada.MOVIMENTO_PONTOS,
      entidadeId: movimento.id,
      dados: {
        pedidoId: pedido.id,
        pontos: pedido.pontosResgatados,
        descontoEmCentavos: pedido.descontoEmCentavos,
      },
    });
  }

  private async aprovarSemCobranca(ator: UsuarioAutenticado | null, pedido: Pedido): Promise<Pedido> {
    pedido.aprovarPagamento();
    const aprovado = await this.pedidos.salvar(pedido);

    await this.pedidos.registrarMudancaDeStatus({
      pedidoId: aprovado.id!,
      statusAnterior: EnumStatusPedido.AGUARDANDO_PAGAMENTO,
      statusNovo: aprovado.status,
      usuarioId: null,
    });
    await this.auditoria.registrar({
      usuarioId: ator?.id ?? null,
      acao: EnumAcaoAuditoria.STATUS_PEDIDO_ALTERADO,
      entidade: EnumEntidadeAuditada.PEDIDO,
      entidadeId: aprovado.id!,
      dados: {
        statusAnterior: EnumStatusPedido.AGUARDANDO_PAGAMENTO,
        statusNovo: aprovado.status,
        pagoComPontos: true,
      },
    });

    return aprovado;
  }

  private async carregarProdutos(unidadeId: number, itens: ItemSolicitado[]): Promise<Map<number, ProdutoParaVenda>> {
    const ids = [...new Set(itens.map((item) => item.produtoId))];
    const encontrados = await this.produtosParaVenda.buscarNaUnidade(unidadeId, ids);
    const produtos = new Map(encontrados.map((produto) => [produto.produtoId, produto]));

    for (const id of ids) {
      const produto = produtos.get(id);

      if (!produto) {
        throw new ProdutoNaoEncontrado(id);
      }

      if (!produto.disponivelNaUnidade) {
        throw new ProdutoIndisponivel(id);
      }
    }

    return produtos;
  }

  private async baixarEstoque(pedido: Pedido, item: ItemPedido): Promise<void> {
    const saldo = await this.estoque.subtrairDoSaldo(pedido.unidadeId, item.produtoId, item.quantidade);

    if (saldo === null) {
      throw new EstoqueInsuficiente(item.produtoId);
    }

    await this.estoque.salvarMovimentacao(
      MovimentacaoEstoque.criar({
        unidadeId: pedido.unidadeId,
        produtoId: item.produtoId,
        tipo: EnumTipoMovimentacao.SAIDA,
        quantidade: item.quantidade,
        usuarioId: pedido.registradoPorId,
        pedidoId: pedido.id!,
      }),
    );
  }
}
