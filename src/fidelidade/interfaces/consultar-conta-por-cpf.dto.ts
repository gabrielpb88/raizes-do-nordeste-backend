import { ApiProperty } from '@nestjs/swagger';
import { CpfValido } from './cpf.decorator';

export class ConsultarContaPorCpfDto {
  @ApiProperty({ example: '529.982.247-25', description: 'CPF informado pelo cliente no balcão' })
  @CpfValido('cpf')
  cpf!: string;
}
