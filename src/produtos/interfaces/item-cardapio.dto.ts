import { ApiProperty } from '@nestjs/swagger';
import { centavosParaReais } from '../../shared/domain/dinheiro';
import { ItemCardapio } from '../domain/item-cardapio';

export class CategoriaDoItemDto {
  @ApiProperty({ example: 1 })
  id!: number;

  @ApiProperty({ example: 'Cuscuz' })
  nome!: string;
}

export class ItemCardapioDto {
  @ApiProperty({ example: 1 })
  produtoId!: number;

  @ApiProperty({ example: 'Cuscuz com queijo coalho' })
  nome!: string;

  @ApiProperty({
    example: 'Cuscuz de milho com queijo coalho na chapa e manteiga da terra.',
  })
  descricao!: string;

  @ApiProperty({ example: 14.9, description: 'Preço em reais' })
  preco!: number;

  @ApiProperty({ type: CategoriaDoItemDto })
  categoria!: CategoriaDoItemDto;

  @ApiProperty({
    example: true,
    description: 'false quando o item está esgotado na unidade',
  })
  disponivel!: boolean;

  static deItem(item: ItemCardapio): ItemCardapioDto {
    return {
      produtoId: item.produtoId,
      nome: item.nome,
      descricao: item.descricao,
      preco: centavosParaReais(item.precoEmCentavos),
      categoria: { id: item.categoria.id, nome: item.categoria.nome },
      disponivel: item.disponivel,
    };
  }
}

export class CardapioPaginadoDto {
  @ApiProperty({ type: [ItemCardapioDto] })
  itens!: ItemCardapioDto[];

  @ApiProperty({ example: 1 })
  pagina!: number;

  @ApiProperty({ example: 20 })
  limite!: number;

  @ApiProperty({ example: 12 })
  total!: number;

  @ApiProperty({ example: 1 })
  totalPaginas!: number;
}
