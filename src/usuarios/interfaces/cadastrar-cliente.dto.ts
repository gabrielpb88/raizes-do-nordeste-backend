import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty, IsString, MaxLength } from 'class-validator';
import {
  ToLowerCase,
  Trim,
} from '../../shared/interfaces/validacao/transforms';
import {
  SenhaValida,
  TAMANHO_MAXIMO_SENHA,
  TAMANHO_MINIMO_SENHA,
} from './senha.decorator';

export class CadastrarClienteDto {
  @ApiProperty({ example: 'Maria da Silva', maxLength: 100 })
  @Trim()
  @MaxLength(100, { message: 'nome deve ter no máximo 100 caracteres' })
  @IsString({ message: 'nome deve ser um texto' })
  @IsNotEmpty({ message: 'nome é obrigatório' })
  nome!: string;

  @ApiProperty({ example: 'maria@email.com.br', maxLength: 254 })
  @ToLowerCase()
  @MaxLength(254, { message: 'email deve ter no máximo 254 caracteres' })
  @IsEmail({}, { message: 'email deve ser um e-mail válido' })
  @IsNotEmpty({ message: 'email é obrigatório' })
  email!: string;

  @ApiProperty({
    example: 'Cuscuz@2026',
    minLength: TAMANHO_MINIMO_SENHA,
    maxLength: TAMANHO_MAXIMO_SENHA,
  })
  @SenhaValida('senha')
  senha!: string;
}
