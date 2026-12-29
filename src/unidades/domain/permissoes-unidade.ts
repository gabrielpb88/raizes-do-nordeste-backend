import { AcessoNegado } from '../../shared/domain/acesso-negado.error';
import { garantirAcessoAUnidade } from '../../shared/domain/escopo-unidade';
import { EnumPerfil } from '../../shared/domain/perfil';
import { UsuarioAutenticado } from '../../shared/domain/usuario-autenticado';

const PERFIS_QUE_ALTERAM_SITUACAO: readonly EnumPerfil[] = [EnumPerfil.ADMIN, EnumPerfil.GERENTE];

export function garantirPermissaoParaAlterarSituacao(ator: UsuarioAutenticado, unidadeId: number): void {
  if (!PERFIS_QUE_ALTERAM_SITUACAO.includes(ator.perfil)) {
    throw new AcessoNegado('Perfil sem permissão para alterar a situação da unidade.');
  }

  garantirAcessoAUnidade(ator, unidadeId);
}
