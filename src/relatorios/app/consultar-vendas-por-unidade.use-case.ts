import { Injectable } from '@nestjs/common';
import { RelatorioVendasRepository } from '../domain/relatorio-vendas.repository';
import { somarValores, ValoresDeVenda, VendasDaUnidade } from '../domain/vendas';
import { ConsultaDeVendas, PrepararFiltroDeVendas, RelatorioDeVendas } from './preparar-filtro-de-vendas';

@Injectable()
export class ConsultarVendasPorUnidadeUseCase {
  constructor(
    private readonly prepararFiltro: PrepararFiltroDeVendas,
    private readonly relatorio: RelatorioVendasRepository,
  ) {}

  async executar(consulta: ConsultaDeVendas): Promise<RelatorioDeVendas<VendasDaUnidade, ValoresDeVenda>> {
    const { periodo, filtro } = await this.prepararFiltro.executar(consulta);
    const itens = await this.relatorio.porUnidade(filtro);

    return { periodo, itens, totais: somarValores(itens) };
  }
}
