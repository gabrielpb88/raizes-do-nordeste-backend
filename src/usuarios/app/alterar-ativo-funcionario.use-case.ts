import { Injectable } from '@nestjs/common';
import { AcessoNegado } from '../../shared/domain/acesso-negado.error';
import { UsuarioAutenticado } from '../../shared/domain/usuario-autenticado';
import { FuncionarioNaoEncontrado } from '../domain/funcionario-nao-encontrado.error';
import { podeGerenciarFuncionario } from '../domain/gestao-funcionarios';
import { Usuario } from '../domain/usuario';
import { UsuarioRepository } from '../domain/usuario.repository';

@Injectable()
export class AlterarAtivoFuncionarioUseCase {
  constructor(private readonly usuarios: UsuarioRepository) {}

  async executar(
    ator: UsuarioAutenticado,
    id: number,
    ativo: boolean,
  ): Promise<Usuario> {
    const funcionario = await this.usuarios.buscarPorId(id);

    if (!funcionario?.ehFuncionario()) {
      throw new FuncionarioNaoEncontrado(id);
    }

    if (!podeGerenciarFuncionario(ator, funcionario)) {
      throw new AcessoNegado(
        'Perfil sem permissão para alterar este funcionário.',
      );
    }

    funcionario.alterarAtivo(ativo);

    return this.usuarios.salvar(funcionario);
  }
}
