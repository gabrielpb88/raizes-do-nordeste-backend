import { Injectable } from '@nestjs/common';
import { RelatorioVendasRepository } from '../domain/relatorio-vendas.repository';
import { somarValores, ValoresDeVenda, VendasDoCanal } from '../domain/vendas';
import { ConsultaDeVendas, PrepararFiltroDeVendas, RelatorioDeVendas } from './preparar-filtro-de-vendas';

@Injectable()
export class ConsultarVendasPorCanalUseCase {
  constructor(
    private readonly prepararFiltro: PrepararFiltroDeVendas,
    private readonly relatorio: RelatorioVendasRepository,
  ) {}

  async executar(consulta: ConsultaDeVendas): Promise<RelatorioDeVendas<VendasDoCanal, ValoresDeVenda>> {
    const { periodo, filtro } = await this.prepararFiltro.executar(consulta);
    const itens = await this.relatorio.porCanal(filtro);

    return { periodo, itens, totais: somarValores(itens) };
  }
}
