import { Paginacao } from '../../shared/app/paginacao';
import { PerfilFuncionario } from '../../shared/domain/perfil';
import { Usuario } from './usuario';

export interface FiltroFuncionarios {
  perfis: readonly PerfilFuncionario[];
  unidadeId?: number;
  ativo?: boolean;
}

export interface PaginaUsuarios {
  itens: Usuario[];
  total: number;
}

export abstract class UsuarioRepository {
  abstract buscarPorId(id: number): Promise<Usuario | null>;

  abstract buscarPorEmail(email: string): Promise<Usuario | null>;

  abstract buscarPorMatricula(matricula: string): Promise<Usuario | null>;

  abstract listarFuncionarios(
    filtro: FiltroFuncionarios,
    paginacao: Paginacao,
  ): Promise<PaginaUsuarios>;

  abstract salvar(usuario: Usuario): Promise<Usuario>;
}
