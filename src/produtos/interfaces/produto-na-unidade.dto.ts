import { ApiProperty } from '@nestjs/swagger';
import { ProdutoUnidade } from '../domain/produto-unidade';

export class ProdutoNaUnidadeDto {
  @ApiProperty({ example: 1 })
  unidadeId!: number;

  @ApiProperty({ example: 1 })
  produtoId!: number;

  @ApiProperty({ example: true, description: 'Ativo no cardápio da unidade' })
  ativo!: boolean;

  @ApiProperty({ example: 0, description: 'Saldo em estoque na unidade' })
  saldo!: number;

  @ApiProperty({ example: '2026-12-13T18:00:00.000Z' })
  atualizadoEm!: string;

  static deProdutoUnidade(produtoUnidade: ProdutoUnidade): ProdutoNaUnidadeDto {
    return {
      unidadeId: produtoUnidade.unidadeId,
      produtoId: produtoUnidade.produtoId,
      ativo: produtoUnidade.ativo,
      saldo: produtoUnidade.saldo,
      atualizadoEm: produtoUnidade.atualizadoEm!.toISOString(),
    };
  }
}
