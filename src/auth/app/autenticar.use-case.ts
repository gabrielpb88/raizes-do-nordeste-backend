import { randomUUID } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { PasswordHasher } from '../../usuarios/domain/password-hasher';
import { Usuario } from '../../usuarios/domain/usuario';
import { UsuarioRepository } from '../../usuarios/domain/usuario.repository';
import { CredenciaisInvalidas } from '../domain/credenciais-invalidas.error';
import { EmissorToken, TokenEmitido } from '../domain/emissor-token';

export type Credenciais =
  { email: string; senha: string } | { matricula: string; senha: string };

@Injectable()
export class AutenticarUseCase {
  private hashFicticio?: Promise<string>;

  constructor(
    private readonly usuarios: UsuarioRepository,
    private readonly passwordHasher: PasswordHasher,
    private readonly emissorToken: EmissorToken,
  ) {}

  async executar(credenciais: Credenciais): Promise<TokenEmitido> {
    const usuario = await this.buscarUsuario(credenciais);
    const senhaConfere = await this.passwordHasher.verify(
      credenciais.senha,
      usuario?.senhaHash ?? (await this.obterHashFicticio()),
    );

    if (!usuario || !senhaConfere || !usuario.ativo) {
      throw new CredenciaisInvalidas();
    }

    return this.emissorToken.emitir(usuario.paraAutenticado());
  }

  private async buscarUsuario(
    credenciais: Credenciais,
  ): Promise<Usuario | null> {
    if ('email' in credenciais) {
      const usuario = await this.usuarios.buscarPorEmail(credenciais.email);
      return usuario?.ehFuncionario() ? null : usuario;
    }

    const usuario = await this.usuarios.buscarPorMatricula(
      credenciais.matricula,
    );
    return usuario?.ehFuncionario() ? usuario : null;
  }

  private obterHashFicticio(): Promise<string> {
    this.hashFicticio ??= this.passwordHasher.hash(randomUUID());

    return this.hashFicticio;
  }
}
