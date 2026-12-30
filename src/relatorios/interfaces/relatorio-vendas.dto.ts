import { ApiProperty } from '@nestjs/swagger';
import { EnumCanalPedido } from '../../pedidos/domain/pedido';
import { centavosParaReais } from '../../shared/domain/dinheiro';
import { RelatorioDeVendas } from '../app/preparar-filtro-de-vendas';
import { Periodo } from '../domain/periodo';
import { TotaisDeProdutos, ValoresDeVenda, VendasDaUnidade, VendasDoCanal, VendasDoProduto } from '../domain/vendas';

export class PeriodoDto {
  @ApiProperty({ example: '2026-12-01' })
  de!: string;

  @ApiProperty({ example: '2026-12-31' })
  ate!: string;

  static dePeriodo(periodo: Periodo): PeriodoDto {
    return { de: periodo.de, ate: periodo.ate };
  }
}

export class ValoresDeVendaDto {
  @ApiProperty({ example: 42, description: 'Pedidos com pagamento aprovado' })
  pedidos!: number;

  @ApiProperty({ example: 1250.5, description: 'Soma dos itens, em reais' })
  subtotal!: number;

  @ApiProperty({ example: 12, description: 'Desconto do resgate de pontos, em reais' })
  desconto!: number;

  @ApiProperty({ example: 1238.5, description: 'Total pago (subtotal menos o desconto), em reais' })
  totalVendido!: number;

  static deValores(valores: ValoresDeVenda): ValoresDeVendaDto {
    return {
      pedidos: valores.pedidos,
      subtotal: centavosParaReais(valores.subtotalEmCentavos),
      desconto: centavosParaReais(valores.descontoEmCentavos),
      totalVendido: centavosParaReais(valores.totalEmCentavos),
    };
  }
}

export class VendasDaUnidadeDto extends ValoresDeVendaDto {
  @ApiProperty({ example: 1 })
  unidadeId!: number;

  @ApiProperty({ example: 'Raízes do Nordeste - Boa Viagem' })
  unidade!: string;

  static deVendas(vendas: VendasDaUnidade): VendasDaUnidadeDto {
    return { unidadeId: vendas.unidadeId, unidade: vendas.unidade, ...ValoresDeVendaDto.deValores(vendas) };
  }
}

export class VendasDoCanalDto extends ValoresDeVendaDto {
  @ApiProperty({ enum: EnumCanalPedido, example: EnumCanalPedido.APP })
  canalPedido!: EnumCanalPedido;

  static deVendas(vendas: VendasDoCanal): VendasDoCanalDto {
    return { canalPedido: vendas.canalPedido, ...ValoresDeVendaDto.deValores(vendas) };
  }
}

export class VendasDoProdutoDto {
  @ApiProperty({ example: 1 })
  produtoId!: number;

  @ApiProperty({ example: 'Cuscuz com ovo' })
  produto!: string;

  @ApiProperty({ example: 30, description: 'Unidades vendidas' })
  quantidade!: number;

  @ApiProperty({
    example: 435,
    description: 'Quantidade vezes o preço do momento da venda, em reais, sem o desconto do resgate de pontos',
  })
  receita!: number;

  static deVendas(vendas: VendasDoProduto): VendasDoProdutoDto {
    return {
      produtoId: vendas.produtoId,
      produto: vendas.produto,
      quantidade: vendas.quantidade,
      receita: centavosParaReais(vendas.receitaEmCentavos),
    };
  }
}

export class TotaisDeProdutosDto {
  @ApiProperty({ example: 120 })
  quantidade!: number;

  @ApiProperty({ example: 1250.5 })
  receita!: number;

  static deTotais(totais: TotaisDeProdutos): TotaisDeProdutosDto {
    return { quantidade: totais.quantidade, receita: centavosParaReais(totais.receitaEmCentavos) };
  }
}

export class VendasPorUnidadeDto {
  @ApiProperty({ type: PeriodoDto })
  periodo!: PeriodoDto;

  @ApiProperty({ type: [VendasDaUnidadeDto], description: 'Da unidade que mais vendeu para a que menos vendeu' })
  itens!: VendasDaUnidadeDto[];

  @ApiProperty({ type: ValoresDeVendaDto })
  totais!: ValoresDeVendaDto;

  static deRelatorio(relatorio: RelatorioDeVendas<VendasDaUnidade, ValoresDeVenda>): VendasPorUnidadeDto {
    return {
      periodo: PeriodoDto.dePeriodo(relatorio.periodo),
      itens: relatorio.itens.map((vendas) => VendasDaUnidadeDto.deVendas(vendas)),
      totais: ValoresDeVendaDto.deValores(relatorio.totais),
    };
  }
}

export class VendasPorCanalDto {
  @ApiProperty({ type: PeriodoDto })
  periodo!: PeriodoDto;

  @ApiProperty({ type: [VendasDoCanalDto], description: 'Do canal que mais vendeu para o que menos vendeu' })
  itens!: VendasDoCanalDto[];

  @ApiProperty({ type: ValoresDeVendaDto })
  totais!: ValoresDeVendaDto;

  static deRelatorio(relatorio: RelatorioDeVendas<VendasDoCanal, ValoresDeVenda>): VendasPorCanalDto {
    return {
      periodo: PeriodoDto.dePeriodo(relatorio.periodo),
      itens: relatorio.itens.map((vendas) => VendasDoCanalDto.deVendas(vendas)),
      totais: ValoresDeVendaDto.deValores(relatorio.totais),
    };
  }
}

export class VendasPorProdutoDto {
  @ApiProperty({ type: PeriodoDto })
  periodo!: PeriodoDto;

  @ApiProperty({ type: [VendasDoProdutoDto], description: 'Do produto mais vendido para o menos vendido' })
  itens!: VendasDoProdutoDto[];

  @ApiProperty({ type: TotaisDeProdutosDto })
  totais!: TotaisDeProdutosDto;

  static deRelatorio(relatorio: RelatorioDeVendas<VendasDoProduto, TotaisDeProdutos>): VendasPorProdutoDto {
    return {
      periodo: PeriodoDto.dePeriodo(relatorio.periodo),
      itens: relatorio.itens.map((vendas) => VendasDoProdutoDto.deVendas(vendas)),
      totais: TotaisDeProdutosDto.deTotais(relatorio.totais),
    };
  }
}
