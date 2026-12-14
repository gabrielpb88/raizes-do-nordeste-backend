import {
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthGuard } from '@nestjs/passport';
import { ROTA_PUBLICA } from '../../shared/interfaces/auth/publica.decorator';

@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  constructor(private readonly reflector: Reflector) {
    super();
  }

  canActivate(contexto: ExecutionContext) {
    const publica = this.reflector.getAllAndOverride<boolean | undefined>(
      ROTA_PUBLICA,
      [contexto.getHandler(), contexto.getClass()],
    );

    return publica ? true : super.canActivate(contexto);
  }

  handleRequest<T>(erro: unknown, usuario: T | false): T {
    if (erro || !usuario) {
      throw new UnauthorizedException();
    }

    return usuario;
  }
}
