import { ApiProperty } from '@nestjs/swagger';
import { centavosParaReais } from '../../shared/domain/dinheiro';
import type { TipoMovimentoPontos } from '../domain/movimento-pontos';
import { ContaFidelidade } from '../domain/conta-fidelidade';
import { mascararCpf } from '../domain/cpf';
import { MovimentoPontos, TIPOS_MOVIMENTO_PONTOS } from '../domain/movimento-pontos';
import { descontoDoResgate } from '../domain/regras-de-pontos';

export class ContaFidelidadeDto {
  @ApiProperty({ example: '***.982.247-**', description: 'CPF mascarado' })
  cpf!: string;

  @ApiProperty({ example: 120 })
  saldoPontos!: number;

  @ApiProperty({ example: 12, description: 'Valor do saldo no resgate, em reais (R$ 0,10 por ponto)' })
  saldoEmReais!: number;

  @ApiProperty({ example: '2026-12-28T12:00:00.000Z' })
  aderiuEm!: string;

  static deConta(conta: ContaFidelidade): ContaFidelidadeDto {
    return {
      cpf: mascararCpf(conta.cpf),
      saldoPontos: conta.saldoPontos,
      saldoEmReais: centavosParaReais(descontoDoResgate(conta.saldoPontos)),
      aderiuEm: conta.aderiuEm.toISOString(),
    };
  }
}

export class MovimentoPontosDto {
  @ApiProperty({ example: 1 })
  id!: number;

  @ApiProperty({ type: Number, nullable: true, example: 10 })
  pedidoId!: number | null;

  @ApiProperty({ enum: TIPOS_MOVIMENTO_PONTOS, example: 'CREDITO' })
  tipo!: TipoMovimentoPontos;

  @ApiProperty({
    example: 50,
    description: 'Pontos somados (positivo) ou retirados (negativo) do saldo',
  })
  pontos!: number;

  @ApiProperty({ example: '2026-12-28T12:00:00.000Z' })
  criadoEm!: string;

  static deMovimento(movimento: MovimentoPontos): MovimentoPontosDto {
    return {
      id: movimento.id,
      pedidoId: movimento.pedidoId,
      tipo: movimento.tipo,
      pontos: movimento.pontos,
      criadoEm: movimento.criadoEm.toISOString(),
    };
  }
}

export class MovimentosPontosPaginadosDto {
  @ApiProperty({ type: [MovimentoPontosDto] })
  itens!: MovimentoPontosDto[];

  @ApiProperty({ example: 1 })
  pagina!: number;

  @ApiProperty({ example: 20 })
  limite!: number;

  @ApiProperty({ example: 2 })
  total!: number;

  @ApiProperty({ example: 1 })
  totalPaginas!: number;
}
