import { Injectable } from '@nestjs/common';
import { UsuarioAutenticado } from '../../shared/domain/usuario-autenticado';
import { MudancaDeStatusRegistrada } from '../domain/mudanca-de-status';
import { Pedido } from '../domain/pedido';
import { PedidoNaoEncontrado } from '../domain/pedido-nao-encontrado.error';
import { PedidoRepository } from '../domain/pedido.repository';
import { garantirPermissaoParaConsultarPedido } from '../domain/permissoes-pedido';

export interface PedidoComHistorico {
  pedido: Pedido;
  historicoStatus: MudancaDeStatusRegistrada[];
}

@Injectable()
export class BuscarPedidoUseCase {
  constructor(private readonly pedidos: PedidoRepository) {}

  async executar(ator: UsuarioAutenticado, id: number): Promise<PedidoComHistorico> {
    const pedido = await this.pedidos.buscarPorId(id);

    if (!pedido) {
      throw new PedidoNaoEncontrado(id);
    }

    garantirPermissaoParaConsultarPedido(ator, pedido);

    return { pedido, historicoStatus: await this.pedidos.listarHistoricoDeStatus(id) };
  }
}
