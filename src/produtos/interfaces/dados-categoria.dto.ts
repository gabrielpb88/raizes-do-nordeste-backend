import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';
import { Trim } from '../../shared/interfaces/validacao/transforms';

export class DadosCategoriaDto {
  @ApiProperty({ example: 'Cuscuz', maxLength: 60 })
  @Trim()
  @MaxLength(60, { message: 'nome deve ter no máximo 60 caracteres' })
  @IsString({ message: 'nome deve ser um texto' })
  @IsNotEmpty({ message: 'nome é obrigatório' })
  nome!: string;
}
