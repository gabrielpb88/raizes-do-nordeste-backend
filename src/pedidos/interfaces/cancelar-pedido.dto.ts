import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';
import { Trim } from '../../shared/interfaces/validacao/transforms';

export class CancelarPedidoDto {
  @ApiPropertyOptional({ example: 'Cliente desistiu do pedido', maxLength: 500 })
  @IsOptional()
  @Trim()
  @MaxLength(500, { message: 'motivo deve ter no máximo 500 caracteres' })
  @IsNotEmpty({ message: 'motivo não pode ser vazio' })
  @IsString({ message: 'motivo deve ser um texto' })
  motivo?: string;
}
