import { Injectable } from '@nestjs/common';
import { EstoqueRepository } from '../../estoque/domain/estoque.repository';
import { MovimentacaoEstoque } from '../../estoque/domain/movimentacao-estoque';
import { Auditoria } from '../../shared/app/auditoria';
import { UnitOfWork } from '../../shared/app/unit-of-work';
import { UsuarioAutenticado } from '../../shared/domain/usuario-autenticado';
import { EstornoDePagamento } from '../domain/estorno-de-pagamento';
import { Pedido } from '../domain/pedido';
import { PedidoNaoEncontrado } from '../domain/pedido-nao-encontrado.error';
import { PedidoRepository } from '../domain/pedido.repository';
import { garantirPermissaoParaCancelarPedido } from '../domain/permissoes-pedido';

@Injectable()
export class CancelarPedidoUseCase {
  constructor(
    private readonly pedidos: PedidoRepository,
    private readonly estoque: EstoqueRepository,
    private readonly estornos: EstornoDePagamento,
    private readonly unitOfWork: UnitOfWork,
    private readonly auditoria: Auditoria,
  ) {}

  executar(ator: UsuarioAutenticado | null, pedidoId: number, motivo: string | null): Promise<Pedido> {
    return this.unitOfWork.execute(async () => {
      const pedido = await this.pedidos.buscarPorIdComBloqueio(pedidoId);

      if (!pedido) {
        throw new PedidoNaoEncontrado(pedidoId);
      }

      garantirPermissaoParaCancelarPedido(ator, pedido);

      const statusAnterior = pedido.status;
      pedido.cancelar(motivo);

      const usuarioId = ator?.id ?? null;
      const salvo = await this.pedidos.salvar(pedido);
      await this.pedidos.registrarMudancaDeStatus({ pedidoId, statusAnterior, statusNovo: salvo.status, usuarioId });

      const itensEmOrdem = [...salvo.itens].sort((a, b) => a.produtoId - b.produtoId);

      for (const item of itensEmOrdem) {
        await this.estoque.somarAoSaldo(salvo.unidadeId, item.produtoId, item.quantidade);
        await this.estoque.salvarMovimentacao(
          MovimentacaoEstoque.criar({
            unidadeId: salvo.unidadeId,
            produtoId: item.produtoId,
            tipo: 'ESTORNO',
            quantidade: item.quantidade,
            usuarioId,
            pedidoId,
          }),
        );
      }

      const pagamentoEstornadoId = await this.estornos.estornarPagamentoDoPedido(pedidoId);

      await this.auditoria.registrar({
        usuarioId,
        acao: 'PEDIDO_CANCELADO',
        entidade: 'pedido',
        entidadeId: pedidoId,
        dados: {
          statusAnterior,
          itens: itensEmOrdem.map((item) => ({ produtoId: item.produtoId, quantidade: item.quantidade })),
          pagamentoEstornadoId,
        },
      });

      return salvo;
    });
  }
}
