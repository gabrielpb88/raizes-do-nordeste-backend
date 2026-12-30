import { Injectable } from '@nestjs/common';
import { RelatorioVendasRepository } from '../domain/relatorio-vendas.repository';
import { somarProdutos, TotaisDeProdutos, VendasDoProduto } from '../domain/vendas';
import { ConsultaDeVendas, PrepararFiltroDeVendas, RelatorioDeVendas } from './preparar-filtro-de-vendas';

@Injectable()
export class ConsultarVendasPorProdutoUseCase {
  constructor(
    private readonly prepararFiltro: PrepararFiltroDeVendas,
    private readonly relatorio: RelatorioVendasRepository,
  ) {}

  async executar(consulta: ConsultaDeVendas): Promise<RelatorioDeVendas<VendasDoProduto, TotaisDeProdutos>> {
    const { periodo, filtro } = await this.prepararFiltro.executar(consulta);
    const itens = await this.relatorio.porProduto(filtro);

    return { periodo, itens, totais: somarProdutos(itens) };
  }
}
