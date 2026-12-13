import { Injectable } from '@nestjs/common';
import { AcessoNegado } from '../../shared/domain/acesso-negado.error';
import { PerfilFuncionario } from '../../shared/domain/perfil';
import { UsuarioAutenticado } from '../../shared/domain/usuario-autenticado';
import { BuscarUnidadeUseCase } from '../../unidades/app/buscar-unidade.use-case';
import { GeradorMatricula } from '../domain/gerador-matricula';
import { podeGerenciarFuncionario } from '../domain/gestao-funcionarios';
import { MatriculaIndisponivel } from '../domain/matricula-indisponivel.error';
import { MatriculaJaCadastrada } from '../domain/matricula-ja-cadastrada.error';
import { PasswordHasher } from '../domain/password-hasher';
import { Usuario } from '../domain/usuario';
import { UsuarioRepository } from '../domain/usuario.repository';

export const TENTATIVAS_GERAR_MATRICULA = 10;

export interface DadosCadastroFuncionario {
  nome: string;
  perfil: PerfilFuncionario;
  unidadeId: number;
  senha: string;
}

@Injectable()
export class CadastrarFuncionarioUseCase {
  constructor(
    private readonly usuarios: UsuarioRepository,
    private readonly buscarUnidade: BuscarUnidadeUseCase,
    private readonly passwordHasher: PasswordHasher,
    private readonly geradorMatricula: GeradorMatricula,
  ) {}

  async executar(
    ator: UsuarioAutenticado,
    dados: DadosCadastroFuncionario,
  ): Promise<Usuario> {
    if (!podeGerenciarFuncionario(ator, dados)) {
      throw new AcessoNegado(
        'Perfil sem permissão para cadastrar este funcionário nesta unidade.',
      );
    }

    await this.buscarUnidade.executar(dados.unidadeId);
    const senhaHash = await this.passwordHasher.hash(dados.senha);

    for (
      let tentativa = 0;
      tentativa < TENTATIVAS_GERAR_MATRICULA;
      tentativa++
    ) {
      const funcionario = Usuario.criarFuncionario({
        nome: dados.nome,
        perfil: dados.perfil,
        unidadeId: dados.unidadeId,
        senhaHash,
        matricula: this.geradorMatricula.gerar(),
      });

      try {
        return await this.usuarios.salvar(funcionario);
      } catch (erro) {
        if (!(erro instanceof MatriculaJaCadastrada)) {
          throw erro;
        }
      }
    }

    throw new MatriculaIndisponivel();
  }
}
