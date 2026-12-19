import { AcessoNegado } from '../../shared/domain/acesso-negado.error';
import { UsuarioAutenticado } from '../../shared/domain/usuario-autenticado';
import { garantirPermissaoParaAlterarCardapio } from './permissoes-cardapio';

const autorizados: { descricao: string; ator: UsuarioAutenticado }[] = [
  {
    descricao: 'ADMIN em qualquer unidade',
    ator: { id: 1, perfil: 'ADMIN', unidadeId: null },
  },
  {
    descricao: 'GERENTE na própria unidade',
    ator: { id: 2, perfil: 'GERENTE', unidadeId: 10 },
  },
];

const recusados: { descricao: string; ator: UsuarioAutenticado }[] = [
  {
    descricao: 'GERENTE de outra unidade',
    ator: { id: 3, perfil: 'GERENTE', unidadeId: 20 },
  },
  {
    descricao: 'ATENDENTE da própria unidade',
    ator: { id: 4, perfil: 'ATENDENTE', unidadeId: 10 },
  },
];

describe('garantirPermissaoParaAlterarCardapio', () => {
  for (const { descricao, ator } of autorizados) {
    it(`permite ${descricao}`, () => {
      expect(() =>
        garantirPermissaoParaAlterarCardapio(ator, 10),
      ).not.toThrow();
    });
  }

  for (const { descricao, ator } of recusados) {
    it(`recusa ${descricao}`, () => {
      expect(() => garantirPermissaoParaAlterarCardapio(ator, 10)).toThrow(
        AcessoNegado,
      );
    });
  }
});
