import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';
import { SenhaValida, TAMANHO_MAXIMO_SENHA, TAMANHO_MINIMO_SENHA } from './senha.decorator';

export class RedefinirSenhaDto {
  @ApiProperty({
    example: 'NovaSenha@2026',
    minLength: TAMANHO_MINIMO_SENHA,
    maxLength: TAMANHO_MAXIMO_SENHA,
  })
  @SenhaValida('novaSenha')
  novaSenha!: string;
}

export class TrocarPropriaSenhaDto extends RedefinirSenhaDto {
  @ApiProperty({ example: 'Cuscuz@2026' })
  @IsString({ message: 'senhaAtual deve ser um texto' })
  @IsNotEmpty({ message: 'senhaAtual é obrigatória' })
  senhaAtual!: string;
}

export class ExcluirDadosPessoaisDto {
  @ApiProperty({ example: 'Cuscuz@2026', description: 'Senha atual, para confirmar a exclusão' })
  @IsString({ message: 'senha deve ser um texto' })
  @IsNotEmpty({ message: 'senha é obrigatória' })
  senha!: string;
}
