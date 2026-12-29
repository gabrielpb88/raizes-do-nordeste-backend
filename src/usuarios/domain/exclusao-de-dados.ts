import { AcessoNegado } from '../../shared/domain/acesso-negado.error';
import { EnumPerfil } from '../../shared/domain/perfil';
import { UsuarioAutenticado } from '../../shared/domain/usuario-autenticado';

export function garantirPermissaoParaExcluirDados(ator: UsuarioAutenticado): void {
  if (ator.perfil !== EnumPerfil.CLIENTE) {
    throw new AcessoNegado('Apenas o cliente solicita a exclusão dos próprios dados.');
  }
}
