import { FiltroDeVendas, VendasDaUnidade, VendasDoCanal, VendasDoProduto } from './vendas';

export abstract class RelatorioVendasRepository {
  abstract porUnidade(filtro: FiltroDeVendas): Promise<VendasDaUnidade[]>;

  abstract porCanal(filtro: FiltroDeVendas): Promise<VendasDoCanal[]>;

  abstract porProduto(filtro: FiltroDeVendas): Promise<VendasDoProduto[]>;
}
