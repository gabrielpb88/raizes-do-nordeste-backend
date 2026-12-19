import { ApiProperty } from '@nestjs/swagger';
import { centavosParaReais } from '../../shared/domain/dinheiro';
import { Produto } from '../domain/produto';

export class ProdutoDto {
  @ApiProperty({ example: 1 })
  id!: number;

  @ApiProperty({ example: 1 })
  categoriaId!: number;

  @ApiProperty({ example: 'Cuscuz com queijo coalho' })
  nome!: string;

  @ApiProperty({
    example: 'Cuscuz de milho com queijo coalho na chapa e manteiga da terra.',
  })
  descricao!: string;

  @ApiProperty({ example: 14.9, description: 'Preço único na rede, em reais' })
  preco!: number;

  @ApiProperty({ example: true, description: 'Ativo na rede' })
  ativo!: boolean;

  @ApiProperty({ example: '2026-12-13T18:00:00.000Z' })
  criadoEm!: string;

  static deProduto(produto: Produto): ProdutoDto {
    return {
      id: produto.id!,
      categoriaId: produto.categoriaId,
      nome: produto.nome,
      descricao: produto.descricao,
      preco: centavosParaReais(produto.precoEmCentavos),
      ativo: produto.ativo,
      criadoEm: produto.criadoEm!.toISOString(),
    };
  }
}

export class ProdutosPaginadosDto {
  @ApiProperty({ type: [ProdutoDto] })
  itens!: ProdutoDto[];

  @ApiProperty({ example: 1 })
  pagina!: number;

  @ApiProperty({ example: 20 })
  limite!: number;

  @ApiProperty({ example: 18 })
  total!: number;

  @ApiProperty({ example: 1 })
  totalPaginas!: number;
}
