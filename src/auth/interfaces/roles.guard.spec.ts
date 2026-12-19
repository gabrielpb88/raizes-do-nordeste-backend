import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Perfil } from '../../shared/domain/perfil';
import { UsuarioAutenticado } from '../../shared/domain/usuario-autenticado';
import { RolesGuard } from './roles.guard';

function contexto(usuario: UsuarioAutenticado): ExecutionContext {
  return {
    getHandler: () => undefined,
    getClass: () => undefined,
    switchToHttp: () => ({ getRequest: () => ({ user: usuario }) }),
  } as unknown as ExecutionContext;
}

function guarda(perfis: Perfil[]): RolesGuard {
  return new RolesGuard({
    getAllAndOverride: () => perfis,
  } as unknown as Reflector);
}

const gerente: UsuarioAutenticado = { id: 1, perfil: 'GERENTE', unidadeId: 3 };

describe('RolesGuard', () => {
  it('libera o perfil permitido', () => {
    expect(guarda(['ADMIN', 'GERENTE']).canActivate(contexto(gerente))).toBe(
      true,
    );
  });

  it('recusa com 403 o perfil não permitido', () => {
    expect(() => guarda(['ADMIN']).canActivate(contexto(gerente))).toThrow(
      ForbiddenException,
    );
  });
});
