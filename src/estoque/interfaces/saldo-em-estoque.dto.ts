import { ApiProperty } from '@nestjs/swagger';
import { SaldoEmEstoque } from '../domain/saldo-em-estoque';

export class SaldoEmEstoqueDto {
  @ApiProperty({ example: 1 })
  produtoId!: number;

  @ApiProperty({ example: 'Cuscuz com queijo coalho' })
  nome!: string;

  @ApiProperty({ example: true, description: 'Ativo no cardápio da unidade' })
  ativoNaUnidade!: boolean;

  @ApiProperty({ example: 30 })
  saldo!: number;

  @ApiProperty({ example: '2026-12-19T12:00:00.000Z' })
  atualizadoEm!: string;

  static deSaldo(saldo: SaldoEmEstoque): SaldoEmEstoqueDto {
    return {
      produtoId: saldo.produtoId,
      nome: saldo.nome,
      ativoNaUnidade: saldo.ativoNaUnidade,
      saldo: saldo.saldo,
      atualizadoEm: saldo.atualizadoEm.toISOString(),
    };
  }
}

export class SaldosPaginadosDto {
  @ApiProperty({ type: [SaldoEmEstoqueDto] })
  itens!: SaldoEmEstoqueDto[];

  @ApiProperty({ example: 1 })
  pagina!: number;

  @ApiProperty({ example: 20 })
  limite!: number;

  @ApiProperty({ example: 10 })
  total!: number;

  @ApiProperty({ example: 1 })
  totalPaginas!: number;
}
