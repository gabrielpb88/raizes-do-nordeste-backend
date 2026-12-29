import { applyDecorators, SetMetadata } from '@nestjs/common';
import { ApiBearerAuth, ApiForbiddenResponse, ApiUnauthorizedResponse } from '@nestjs/swagger';
import { EnumPerfil } from '../../domain/perfil';
import { RespostaErroDto } from '../erros/resposta-erro.dto';

export const PERFIS_PERMITIDOS = 'perfisPermitidos';

export function Autenticado(...perfis: EnumPerfil[]) {
  const decoradores = [
    SetMetadata(PERFIS_PERMITIDOS, perfis),
    ApiBearerAuth(),
    ApiUnauthorizedResponse({
      type: RespostaErroDto,
      description: 'Token ausente, inválido ou expirado (UNAUTHORIZED)',
    }),
  ];

  if (perfis.length > 0) {
    decoradores.push(
      ApiForbiddenResponse({
        type: RespostaErroDto,
        description: `Perfil sem permissão (FORBIDDEN) ou fora do escopo (ACESSO_NEGADO). Perfis permitidos: ${perfis.join(', ')}`,
      }),
    );
  }

  return applyDecorators(...decoradores);
}
