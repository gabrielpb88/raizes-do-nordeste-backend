import { ApiProperty } from '@nestjs/swagger';
import { IsIn, IsNotEmpty, IsString, MaxLength } from 'class-validator';
import type { EnumUf } from '../../shared/domain/uf';
import { UFS } from '../../shared/domain/uf';
import { ToUpperCase, Trim } from '../../shared/interfaces/validacao/transforms';

export class DadosUnidadeDto {
  @ApiProperty({ example: 'Raízes do Nordeste - Boa Viagem', maxLength: 100 })
  @Trim()
  @MaxLength(100, { message: 'nome deve ter no máximo 100 caracteres' })
  @IsString({ message: 'nome deve ser um texto' })
  @IsNotEmpty({ message: 'nome é obrigatório' })
  nome!: string;

  @ApiProperty({ example: 'Av. Boa Viagem, 1000', maxLength: 200 })
  @Trim()
  @MaxLength(200, { message: 'endereco deve ter no máximo 200 caracteres' })
  @IsString({ message: 'endereco deve ser um texto' })
  @IsNotEmpty({ message: 'endereco é obrigatório' })
  endereco!: string;

  @ApiProperty({ example: 'Recife', maxLength: 100 })
  @Trim()
  @MaxLength(100, { message: 'cidade deve ter no máximo 100 caracteres' })
  @IsString({ message: 'cidade deve ser um texto' })
  @IsNotEmpty({ message: 'cidade é obrigatória' })
  cidade!: string;

  @ApiProperty({ example: 'PE', enum: UFS })
  @ToUpperCase()
  @IsIn(UFS, { message: 'uf deve ser a sigla de um estado brasileiro' })
  uf!: EnumUf;

  @ApiProperty({ example: 'Seg a Sex 7h-20h; Sáb 8h-14h', maxLength: 500 })
  @Trim()
  @MaxLength(500, {
    message: 'horarioFuncionamento deve ter no máximo 500 caracteres',
  })
  @IsString({ message: 'horarioFuncionamento deve ser um texto' })
  @IsNotEmpty({ message: 'horarioFuncionamento é obrigatório' })
  horarioFuncionamento!: string;
}
