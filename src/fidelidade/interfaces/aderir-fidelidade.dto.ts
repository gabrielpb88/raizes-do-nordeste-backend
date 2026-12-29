import { ApiProperty } from '@nestjs/swagger';
import { Equals, IsBoolean, IsDefined } from 'class-validator';
import { CpfValido } from './cpf.decorator';

export class AderirFidelidadeDto {
  @ApiProperty({ example: '529.982.247-25', description: 'CPF do cliente, com ou sem pontuação' })
  @CpfValido('cpf')
  cpf!: string;

  @ApiProperty({
    example: true,
    description: 'Consentimento para o tratamento do CPF e do histórico de pontos no programa de fidelidade',
  })
  @Equals(true, { message: 'aceiteFidelidade deve ser true para aderir ao programa' })
  @IsBoolean({ message: 'aceiteFidelidade deve ser verdadeiro ou falso' })
  @IsDefined({ message: 'aceiteFidelidade é obrigatório' })
  aceiteFidelidade!: boolean;
}
