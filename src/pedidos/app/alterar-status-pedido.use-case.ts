import { Injectable } from '@nestjs/common';
import { Auditoria } from '../../shared/app/auditoria';
import { UnitOfWork } from '../../shared/app/unit-of-work';
import { UsuarioAutenticado } from '../../shared/domain/usuario-autenticado';
import { Pedido, StatusAlteravelPelaEquipe } from '../domain/pedido';
import { PedidoNaoEncontrado } from '../domain/pedido-nao-encontrado.error';
import { PedidoRepository } from '../domain/pedido.repository';
import { garantirPermissaoParaAlterarStatus } from '../domain/permissoes-pedido';
import { EnumAcaoAuditoria, EnumEntidadeAuditada } from '../../shared/domain/registro-auditoria';

@Injectable()
export class AlterarStatusPedidoUseCase {
  constructor(
    private readonly pedidos: PedidoRepository,
    private readonly unitOfWork: UnitOfWork,
    private readonly auditoria: Auditoria,
  ) {}

  executar(ator: UsuarioAutenticado, pedidoId: number, novo: StatusAlteravelPelaEquipe): Promise<Pedido> {
    return this.unitOfWork.execute(async () => {
      const pedido = await this.pedidos.buscarPorIdComBloqueio(pedidoId);

      if (!pedido) {
        throw new PedidoNaoEncontrado(pedidoId);
      }

      garantirPermissaoParaAlterarStatus(ator, pedido, novo);

      const statusAnterior = pedido.status;
      pedido.avancarPara(novo);

      const salvo = await this.pedidos.salvar(pedido);
      await this.pedidos.registrarMudancaDeStatus({ pedidoId, statusAnterior, statusNovo: novo, usuarioId: ator.id });
      await this.auditoria.registrar({
        usuarioId: ator.id,
        acao: EnumAcaoAuditoria.STATUS_PEDIDO_ALTERADO,
        entidade: EnumEntidadeAuditada.PEDIDO,
        entidadeId: pedidoId,
        dados: { statusAnterior, statusNovo: novo },
      });

      return salvo;
    });
  }
}
