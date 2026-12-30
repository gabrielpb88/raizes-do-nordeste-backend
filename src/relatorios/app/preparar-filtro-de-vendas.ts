import { Injectable } from '@nestjs/common';
import { EnumCanalPedido } from '../../pedidos/domain/pedido';
import { BuscarUnidadeUseCase } from '../../unidades/app/buscar-unidade.use-case';
import { definirPeriodo, Periodo } from '../domain/periodo';
import { FiltroDeVendas } from '../domain/vendas';

export interface ConsultaDeVendas {
  de?: string;
  ate?: string;
  unidadeId?: number;
  canalPedido?: EnumCanalPedido;
}

export interface RelatorioDeVendas<Item, Totais> {
  periodo: Periodo;
  itens: Item[];
  totais: Totais;
}

export interface FiltroPreparado {
  periodo: Periodo;
  filtro: FiltroDeVendas;
}

@Injectable()
export class PrepararFiltroDeVendas {
  constructor(private readonly buscarUnidade: BuscarUnidadeUseCase) {}

  async executar(consulta: ConsultaDeVendas): Promise<FiltroPreparado> {
    const periodo = definirPeriodo(consulta.de, consulta.ate, new Date());

    if (consulta.unidadeId !== undefined) {
      await this.buscarUnidade.executar(consulta.unidadeId);
    }

    return {
      periodo,
      filtro: {
        inicio: periodo.inicio,
        fim: periodo.fim,
        unidadeId: consulta.unidadeId,
        canalPedido: consulta.canalPedido,
      },
    };
  }
}
