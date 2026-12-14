import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Perfil } from '../../shared/domain/perfil';
import { UsuarioAutenticado } from '../../shared/domain/usuario-autenticado';
import { PERFIS_PERMITIDOS } from '../../shared/interfaces/auth/autenticado.decorator';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(contexto: ExecutionContext): boolean {
    const perfis = this.reflector.getAllAndOverride<Perfil[] | undefined>(
      PERFIS_PERMITIDOS,
      [contexto.getHandler(), contexto.getClass()],
    );

    if (!perfis || perfis.length === 0) {
      return true;
    }

    const usuario = contexto
      .switchToHttp()
      .getRequest<{ user?: UsuarioAutenticado }>().user;

    if (!usuario || !perfis.includes(usuario.perfil)) {
      throw new ForbiddenException();
    }

    return true;
  }
}
