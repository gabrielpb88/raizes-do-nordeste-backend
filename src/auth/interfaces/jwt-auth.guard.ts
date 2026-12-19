import { ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthGuard } from '@nestjs/passport';
import { AUTENTICACAO_OPCIONAL } from '../../shared/interfaces/auth/autenticacao-opcional.decorator';
import { ROTA_PUBLICA } from '../../shared/interfaces/auth/publica.decorator';

@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  constructor(private readonly reflector: Reflector) {
    super();
  }

  canActivate(contexto: ExecutionContext) {
    if (this.marcada(ROTA_PUBLICA, contexto)) {
      return true;
    }

    const semToken = !contexto.switchToHttp().getRequest<{ headers: Record<string, unknown> }>().headers.authorization;

    if (semToken && this.marcada(AUTENTICACAO_OPCIONAL, contexto)) {
      return true;
    }

    return super.canActivate(contexto);
  }

  handleRequest<T>(erro: unknown, usuario: T | false): T {
    if (erro || !usuario) {
      throw new UnauthorizedException();
    }

    return usuario;
  }

  private marcada(chave: string, contexto: ExecutionContext): boolean {
    return (
      this.reflector.getAllAndOverride<boolean | undefined>(chave, [contexto.getHandler(), contexto.getClass()]) ??
      false
    );
  }
}
