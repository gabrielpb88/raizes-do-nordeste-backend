import { AcessoNegado } from '../../shared/domain/acesso-negado.error';
import { UsuarioAutenticado } from '../../shared/domain/usuario-autenticado';
import { garantirPermissaoParaConsultarEstoque, garantirPermissaoParaMovimentarEstoque } from './permissoes-estoque';

const UNIDADE_ID = 10;

const casos: {
  descricao: string;
  garantir: (ator: UsuarioAutenticado, unidadeId: number) => void;
  ator: UsuarioAutenticado;
  permitido: boolean;
}[] = [
  {
    descricao: 'ATENDENTE movimenta o estoque da própria unidade',
    garantir: garantirPermissaoParaMovimentarEstoque,
    ator: { id: 1, perfil: 'ATENDENTE', unidadeId: UNIDADE_ID },
    permitido: true,
  },
  {
    descricao: 'COZINHA não movimenta o estoque',
    garantir: garantirPermissaoParaMovimentarEstoque,
    ator: { id: 2, perfil: 'COZINHA', unidadeId: UNIDADE_ID },
    permitido: false,
  },
  {
    descricao: 'GERENTE não movimenta o estoque de outra unidade (RN12)',
    garantir: garantirPermissaoParaMovimentarEstoque,
    ator: { id: 3, perfil: 'GERENTE', unidadeId: 20 },
    permitido: false,
  },
  {
    descricao: 'COZINHA consulta o estoque da própria unidade',
    garantir: garantirPermissaoParaConsultarEstoque,
    ator: { id: 2, perfil: 'COZINHA', unidadeId: UNIDADE_ID },
    permitido: true,
  },
  {
    descricao: 'CLIENTE não consulta o estoque',
    garantir: garantirPermissaoParaConsultarEstoque,
    ator: { id: 4, perfil: 'CLIENTE', unidadeId: null },
    permitido: false,
  },
];

describe('Permissões de estoque', () => {
  for (const { descricao, garantir, ator, permitido } of casos) {
    it(descricao, () => {
      const verificar = () => garantir(ator, UNIDADE_ID);

      if (permitido) {
        expect(verificar).not.toThrow();
      } else {
        expect(verificar).toThrow(AcessoNegado);
      }
    });
  }
});
