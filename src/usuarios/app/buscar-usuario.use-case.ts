import { Injectable } from '@nestjs/common';
import { Usuario } from '../domain/usuario';
import { UsuarioNaoEncontrado } from '../domain/usuario-nao-encontrado.error';
import { UsuarioRepository } from '../domain/usuario.repository';

@Injectable()
export class BuscarUsuarioUseCase {
  constructor(private readonly usuarios: UsuarioRepository) {}

  async executar(id: number): Promise<Usuario> {
    const usuario = await this.usuarios.buscarPorId(id);

    if (!usuario) {
      throw new UsuarioNaoEncontrado(id);
    }

    return usuario;
  }
}
