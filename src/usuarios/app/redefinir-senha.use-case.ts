import { Injectable } from '@nestjs/common';
import { AcessoNegado } from '../../shared/domain/acesso-negado.error';
import { UsuarioAutenticado } from '../../shared/domain/usuario-autenticado';
import { podeRedefinirSenha } from '../domain/gestao-funcionarios';
import { PasswordHasher } from '../domain/password-hasher';
import { UsuarioRepository } from '../domain/usuario.repository';
import { BuscarUsuarioUseCase } from './buscar-usuario.use-case';

@Injectable()
export class RedefinirSenhaUseCase {
  constructor(
    private readonly usuarios: UsuarioRepository,
    private readonly buscarUsuario: BuscarUsuarioUseCase,
    private readonly passwordHasher: PasswordHasher,
  ) {}

  async executar(
    ator: UsuarioAutenticado,
    id: number,
    novaSenha: string,
  ): Promise<void> {
    const usuario = await this.buscarUsuario.executar(id);

    if (!podeRedefinirSenha(ator, usuario)) {
      throw new AcessoNegado(
        'Perfil sem permissão para redefinir a senha deste usuário.',
      );
    }

    usuario.trocarSenhaHash(await this.passwordHasher.hash(novaSenha));
    await this.usuarios.salvar(usuario);
  }
}
