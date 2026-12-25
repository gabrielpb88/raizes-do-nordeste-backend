import { Injectable } from '@nestjs/common';
import { montarResultadoPaginado, Paginacao, ResultadoPaginado } from '../../shared/app/paginacao';
import { UsuarioAutenticado } from '../../shared/domain/usuario-autenticado';
import { BuscarUnidadeUseCase } from '../../unidades/app/buscar-unidade.use-case';
import { CanalPedido, Pedido, StatusPedido } from '../domain/pedido';
import { PedidoRepository } from '../domain/pedido.repository';
import { escopoDaConsultaDePedidos } from '../domain/permissoes-pedido';

export interface ConsultaPedidos {
  unidadeId?: number;
  canalPedido?: CanalPedido;
  status?: StatusPedido;
}

@Injectable()
export class ListarPedidosUseCase {
  constructor(
    private readonly pedidos: PedidoRepository,
    private readonly buscarUnidade: BuscarUnidadeUseCase,
  ) {}

  async executar(
    ator: UsuarioAutenticado,
    consulta: ConsultaPedidos,
    paginacao: Paginacao,
  ): Promise<ResultadoPaginado<Pedido>> {
    const escopo = escopoDaConsultaDePedidos(ator, consulta.unidadeId);

    if (consulta.unidadeId !== undefined) {
      await this.buscarUnidade.executar(consulta.unidadeId);
    }

    const { itens, total } = await this.pedidos.listar(
      {
        ...escopo,
        canalPedido: consulta.canalPedido,
        status: consulta.status ? [consulta.status] : undefined,
      },
      paginacao,
      'MAIS_RECENTES',
    );

    return montarResultadoPaginado(itens, total, paginacao);
  }
}
