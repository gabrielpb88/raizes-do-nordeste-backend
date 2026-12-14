import { ApiPropertyOptional, ApiProperty } from '@nestjs/swagger';
import {
  IsEmail,
  IsNotEmpty,
  IsString,
  Matches,
  ValidateIf,
  ValidationArguments,
  registerDecorator,
} from 'class-validator';
import {
  ToLowerCase,
  Trim,
} from '../../shared/interfaces/validacao/transforms';

function SemOCampo(outroCampo: string, mensagem: string): PropertyDecorator {
  return (alvo, propriedade) =>
    registerDecorator({
      name: 'semOCampo',
      target: alvo.constructor,
      propertyName: propriedade.toString(),
      options: { message: mensagem },
      validator: {
        validate: (_valor: unknown, argumentos: ValidationArguments) =>
          (argumentos.object as Record<string, unknown>)[outroCampo] ===
          undefined,
      },
    });
}

export class LoginDto {
  @ApiPropertyOptional({
    example: 'admin@raizes.com.br',
    description: 'Clientes e ADMIN. Informe email ou matricula, não os dois.',
  })
  @ValidateIf((login: LoginDto) => login.matricula === undefined)
  @ToLowerCase()
  @IsEmail({}, { message: 'email deve ser um e-mail válido' })
  @IsNotEmpty({ message: 'informe email ou matricula' })
  email?: string;

  @ApiPropertyOptional({
    example: '1001',
    description: 'Funcionários (ATENDENTE, COZINHA e GERENTE). Quatro dígitos.',
  })
  @ValidateIf((login: LoginDto) => login.matricula !== undefined)
  @Trim()
  @Matches(/^\d{4}$/, { message: 'matricula deve ter quatro dígitos' })
  @IsString({ message: 'matricula deve ter quatro dígitos' })
  @SemOCampo('email', 'informe email ou matricula, não os dois')
  matricula?: string;

  @ApiProperty({ example: 'Raizes@Nordeste' })
  @IsString({ message: 'senha deve ser um texto' })
  @IsNotEmpty({ message: 'senha é obrigatória' })
  senha!: string;
}
