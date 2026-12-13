import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean } from 'class-validator';

export class AlterarAtivoDto {
  @ApiProperty({ example: false })
  @IsBoolean({ message: 'ativo deve ser true ou false' })
  ativo!: boolean;
}
