import { AcessoNegado } from './acesso-negado.error';
import { EnumPerfil, ehPerfilFuncionario } from './perfil';
import { UsuarioAutenticado } from './usuario-autenticado';

export function podeAcessarUnidade(usuario: UsuarioAutenticado, unidadeId: number): boolean {
  if (usuario.perfil === EnumPerfil.ADMIN) {
    return true;
  }

  return ehPerfilFuncionario(usuario.perfil) && usuario.unidadeId === unidadeId;
}

export function garantirAcessoAUnidade(usuario: UsuarioAutenticado, unidadeId: number): void {
  if (!podeAcessarUnidade(usuario, unidadeId)) {
    throw new AcessoNegado('Acesso permitido apenas aos dados da própria unidade.');
  }
}
