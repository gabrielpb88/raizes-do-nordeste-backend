import { Injectable } from '@nestjs/common';
import { EmailJaCadastrado } from '../domain/email-ja-cadastrado.error';
import { PasswordHasher } from '../domain/password-hasher';
import { Usuario } from '../domain/usuario';
import { UsuarioRepository } from '../domain/usuario.repository';

export interface DadosCadastroCliente {
  nome: string;
  email: string;
  senha: string;
}

@Injectable()
export class CadastrarClienteUseCase {
  constructor(
    private readonly usuarios: UsuarioRepository,
    private readonly passwordHasher: PasswordHasher,
  ) {}

  async executar(dados: DadosCadastroCliente): Promise<Usuario> {
    if (await this.usuarios.buscarPorEmail(dados.email)) {
      throw new EmailJaCadastrado();
    }

    const cliente = Usuario.criarCliente({
      nome: dados.nome,
      email: dados.email,
      senhaHash: await this.passwordHasher.hash(dados.senha),
    });

    return this.usuarios.salvar(cliente);
  }
}
