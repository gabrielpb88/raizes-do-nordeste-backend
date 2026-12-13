import { Injectable } from '@nestjs/common';
import { UsuarioAutenticado } from '../../shared/domain/usuario-autenticado';
import { PasswordHasher } from '../domain/password-hasher';
import { SenhaAtualIncorreta } from '../domain/senha-atual-incorreta.error';
import { UsuarioRepository } from '../domain/usuario.repository';
import { BuscarUsuarioUseCase } from './buscar-usuario.use-case';

@Injectable()
export class TrocarPropriaSenhaUseCase {
  constructor(
    private readonly usuarios: UsuarioRepository,
    private readonly buscarUsuario: BuscarUsuarioUseCase,
    private readonly passwordHasher: PasswordHasher,
  ) {}

  async executar(
    ator: UsuarioAutenticado,
    senhaAtual: string,
    novaSenha: string,
  ): Promise<void> {
    const usuario = await this.buscarUsuario.executar(ator.id);

    if (!(await this.passwordHasher.verify(senhaAtual, usuario.senhaHash))) {
      throw new SenhaAtualIncorreta();
    }

    usuario.trocarSenhaHash(await this.passwordHasher.hash(novaSenha));
    await this.usuarios.salvar(usuario);
  }
}
