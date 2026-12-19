import { applyDecorators, SetMetadata } from '@nestjs/common';
import { ApiBearerAuth, ApiUnauthorizedResponse } from '@nestjs/swagger';
import { RespostaErroDto } from '../erros/resposta-erro.dto';

export const AUTENTICACAO_OPCIONAL = 'autenticacaoOpcional';

export function AutenticacaoOpcional() {
  return applyDecorators(
    SetMetadata(AUTENTICACAO_OPCIONAL, true),
    ApiBearerAuth(),
    ApiUnauthorizedResponse({
      type: RespostaErroDto,
      description:
        'Token inválido ou expirado (UNAUTHORIZED), ou canal que exige login chamado sem token (LOGIN_OBRIGATORIO)',
    }),
  );
}
