import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { UsuarioAutenticado } from '../../domain/usuario-autenticado';

export const UsuarioLogado = createParamDecorator(
  (_dados: unknown, contexto: ExecutionContext): UsuarioAutenticado =>
    contexto.switchToHttp().getRequest<{ user: UsuarioAutenticado }>().user,
);
