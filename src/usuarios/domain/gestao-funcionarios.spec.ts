import { Perfil } from '../../shared/domain/perfil';
import { UsuarioAutenticado } from '../../shared/domain/usuario-autenticado';
import {
  AlvoGestao,
  podeGerenciarFuncionario,
  podeRedefinirSenha,
} from './gestao-funcionarios';

const ator = (
  perfil: Perfil,
  unidadeId: number | null,
): UsuarioAutenticado => ({ id: 1, perfil, unidadeId });

const casosDeGestao: {
  ator: UsuarioAutenticado;
  alvo: AlvoGestao;
  esperado: boolean;
}[] = [
  {
    ator: ator('ADMIN', null),
    alvo: { perfil: 'GERENTE', unidadeId: 9 },
    esperado: true,
  },
  {
    ator: ator('GERENTE', 1),
    alvo: { perfil: 'ATENDENTE', unidadeId: 1 },
    esperado: true,
  },
  {
    ator: ator('GERENTE', 1),
    alvo: { perfil: 'GERENTE', unidadeId: 1 },
    esperado: false,
  },
  {
    ator: ator('GERENTE', 1),
    alvo: { perfil: 'ATENDENTE', unidadeId: 2 },
    esperado: false,
  },
];

const casosDeRedefinicaoDeSenha: {
  ator: UsuarioAutenticado;
  alvo: AlvoGestao;
  esperado: boolean;
}[] = [
  {
    ator: ator('ADMIN', null),
    alvo: { perfil: 'CLIENTE', unidadeId: null },
    esperado: true,
  },
  {
    ator: ator('GERENTE', 1),
    alvo: { perfil: 'CLIENTE', unidadeId: null },
    esperado: false,
  },
];

describe('Gestão de funcionários', () => {
  for (const { ator: quem, alvo, esperado } of casosDeGestao) {
    it(`${quem.perfil} (unidade ${quem.unidadeId}) gerencia ${alvo.perfil} da unidade ${alvo.unidadeId}: ${esperado}`, () => {
      expect(podeGerenciarFuncionario(quem, alvo)).toBe(esperado);
    });
  }

  for (const { ator: quem, alvo, esperado } of casosDeRedefinicaoDeSenha) {
    it(`${quem.perfil} (unidade ${quem.unidadeId}) redefine a senha de ${alvo.perfil} da unidade ${alvo.unidadeId}: ${esperado}`, () => {
      expect(podeRedefinirSenha(quem, alvo)).toBe(esperado);
    });
  }
});
