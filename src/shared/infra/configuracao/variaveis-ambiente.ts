import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import {
  IsInt,
  IsString,
  Matches,
  Max,
  Min,
  MinLength,
  validateSync,
} from 'class-validator';

/**
 * Variáveis de ambiente usadas pela API. Elas são validadas na inicialização,
 * e a aplicação não sobe se alguma estiver ausente ou inválida.
 */
export class VariaveisAmbiente {
  @IsInt()
  @Min(1)
  @Max(65535)
  PORT: number = 3000;

  @IsString()
  @Matches(/^postgres(ql)?:\/\/.+/, {
    message: 'DATABASE_URL deve ser uma URL de conexão do PostgreSQL',
  })
  DATABASE_URL!: string;

  @IsString()
  @MinLength(32, {
    message: 'JWT_SECRET deve ter pelo menos 32 caracteres',
  })
  JWT_SECRET!: string;

  @IsString()
  @Matches(/^\d+[smhd]?$/, {
    message:
      'JWT_EXPIRES_IN deve ser um número de segundos ou terminar em s, m, h ou d (ex.: 1h)',
  })
  JWT_EXPIRES_IN!: string;

  @IsInt()
  @Min(1)
  PAGAMENTO_TEMPO_LIMITE_MS!: number;
}

export function validarVariaveisAmbiente(
  configuracao: Record<string, unknown>,
): VariaveisAmbiente {
  const variaveis = plainToInstance(VariaveisAmbiente, configuracao, {
    enableImplicitConversion: true,
  });

  const erros = validateSync(variaveis, { skipMissingProperties: false });

  if (erros.length > 0) {
    const problemas = erros
      .map((erro) => {
        const mensagens = Object.values(erro.constraints ?? {}).join('; ');
        return `- ${erro.property}: ${mensagens}`;
      })
      .join('\n');

    throw new Error(`Variáveis de ambiente inválidas:\n${problemas}`);
  }

  return variaveis;
}
