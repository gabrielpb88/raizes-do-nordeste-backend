import { applyDecorators } from '@nestjs/common';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsISO8601, IsOptional, Matches } from 'class-validator';
import { EnumCanalPedido } from '../../pedidos/domain/pedido';
import { IdOpcional } from '../../shared/interfaces/validacao/id.decorator';
import { listarValores } from '../../shared/interfaces/validacao/listar-valores';
import type { ConsultaDeVendas } from '../app/preparar-filtro-de-vendas';

function DataOpcional(campo: string) {
  const message = `${campo} deve ser uma data válida no formato AAAA-MM-DD`;

  return applyDecorators(
    IsOptional(),
    IsISO8601({ strict: true }, { message }),
    Matches(/^\d{4}-\d{2}-\d{2}$/, { message }),
  );
}

export class ConsultarVendasDto {
  @ApiPropertyOptional({
    example: '2026-12-01',
    description: 'Primeiro dia do período (AAAA-MM-DD, horário de Brasília). Sem ele, o dia 1 do mês atual.',
  })
  @DataOpcional('de')
  de?: string;

  @ApiPropertyOptional({
    example: '2026-12-31',
    description: 'Último dia do período, inclusive (AAAA-MM-DD, horário de Brasília). Sem ele, hoje.',
  })
  @DataOpcional('ate')
  ate?: string;

  @ApiPropertyOptional({ example: 1, description: 'Só as vendas desta unidade' })
  @IdOpcional('unidadeId')
  unidadeId?: number;

  @ApiPropertyOptional({ enum: EnumCanalPedido, example: EnumCanalPedido.APP, description: 'Só as vendas deste canal' })
  @IsOptional()
  @IsEnum(EnumCanalPedido, { message: `canalPedido deve ser ${listarValores(EnumCanalPedido)}` })
  canalPedido?: EnumCanalPedido;

  paraConsulta(): ConsultaDeVendas {
    return { de: this.de, ate: this.ate, unidadeId: this.unidadeId, canalPedido: this.canalPedido };
  }
}
