import { Injectable } from '@nestjs/common';
import { montarResultadoPaginado, Paginacao, ResultadoPaginado } from '../../shared/app/paginacao';
import { UsuarioAutenticado } from '../../shared/domain/usuario-autenticado';
import { BuscarUnidadeUseCase } from '../../unidades/app/buscar-unidade.use-case';
import { Pedido, STATUS_NA_FILA_DA_COZINHA } from '../domain/pedido';
import { EnumOrdemPedidos, PedidoRepository } from '../domain/pedido.repository';
import { escopoDaFilaDaCozinha } from '../domain/permissoes-pedido';

@Injectable()
export class ListarFilaDaCozinhaUseCase {
  constructor(
    private readonly pedidos: PedidoRepository,
    private readonly buscarUnidade: BuscarUnidadeUseCase,
  ) {}

  async executar(
    ator: UsuarioAutenticado,
    unidadeId: number | undefined,
    paginacao: Paginacao,
  ): Promise<ResultadoPaginado<Pedido>> {
    const escopo = escopoDaFilaDaCozinha(ator, unidadeId);

    if (unidadeId !== undefined) {
      await this.buscarUnidade.executar(unidadeId);
    }

    const { itens, total } = await this.pedidos.listar(
      { unidadeId: escopo.unidadeId, status: STATUS_NA_FILA_DA_COZINHA },
      paginacao,
      EnumOrdemPedidos.MAIS_ANTIGOS,
    );

    return montarResultadoPaginado(itens, total, paginacao);
  }
}
