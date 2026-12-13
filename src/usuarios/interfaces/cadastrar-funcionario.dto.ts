import { ApiProperty } from '@nestjs/swagger';
import {
  IsIn,
  IsInt,
  IsNotEmpty,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import type { PerfilFuncionario } from '../../shared/domain/perfil';
import { PERFIS_FUNCIONARIO } from '../../shared/domain/perfil';
import { Trim } from '../../shared/interfaces/validacao/transforms';
import {
  SenhaValida,
  TAMANHO_MAXIMO_SENHA,
  TAMANHO_MINIMO_SENHA,
} from './senha.decorator';

export class CadastrarFuncionarioDto {
  @ApiProperty({ example: 'José Ferreira', maxLength: 100 })
  @Trim()
  @MaxLength(100, { message: 'nome deve ter no máximo 100 caracteres' })
  @IsString({ message: 'nome deve ser um texto' })
  @IsNotEmpty({ message: 'nome é obrigatório' })
  nome!: string;

  @ApiProperty({
    enum: PERFIS_FUNCIONARIO,
    example: 'ATENDENTE',
    description:
      'GERENTE cadastra ATENDENTE e COZINHA; ADMIN também cadastra GERENTE',
  })
  @IsIn(PERFIS_FUNCIONARIO, {
    message: 'perfil deve ser ATENDENTE, COZINHA ou GERENTE',
  })
  perfil!: PerfilFuncionario;

  @ApiProperty({
    example: 1,
    description: 'GERENTE só cadastra na própria unidade',
  })
  @Max(2147483647, { message: 'unidadeId deve ser um número inteiro positivo' })
  @Min(1, { message: 'unidadeId deve ser um número inteiro positivo' })
  @IsInt({ message: 'unidadeId deve ser um número inteiro positivo' })
  unidadeId!: number;

  @ApiProperty({
    example: 'Inicial@2026',
    minLength: TAMANHO_MINIMO_SENHA,
    maxLength: TAMANHO_MAXIMO_SENHA,
  })
  @SenhaValida('senha')
  senha!: string;
}
