import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class DetalheErroDto {
  @ApiProperty({ example: 'canalPedido' })
  field!: string;

  @ApiProperty({
    example: 'canalPedido deve ser APP, TOTEM, BALCAO, PICKUP ou WEB',
  })
  issue!: string;
}

export class RespostaErroDto {
  @ApiProperty({ example: 'VALIDATION_ERROR' })
  error!: string;

  @ApiProperty({ example: 'Invalid request data.' })
  message!: string;

  @ApiProperty({ type: [DetalheErroDto] })
  details!: DetalheErroDto[];

  @ApiProperty({ example: '2026-12-09T18:00:00.000Z' })
  timestamp!: string;

  @ApiProperty({ example: '/pedidos' })
  path!: string;

  @ApiPropertyOptional({ example: '5f0c2a52-3a8e-4b7e-9d0f-6a1d2b3c4d5e' })
  requestId?: string;
}
