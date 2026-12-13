import { Perfil } from '../../shared/domain/perfil';
import { UsuarioAutenticado } from '../../shared/domain/usuario-autenticado';
import {
  AlvoGestao,
  perfisGerenciadosPor,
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
    ator: ator('ADMIN', null),
    alvo: { perfil: 'ATENDENTE', unidadeId: 9 },
    esperado: true,
  },
  {
    ator: ator('ADMIN', null),
    alvo: { perfil: 'ADMIN', unidadeId: null },
    esperado: false,
  },
  {
    ator: ator('ADMIN', null),
    alvo: { perfil: 'CLIENTE', unidadeId: null },
    esperado: false,
  },
  {
    ator: ator('GERENTE', 1),
    alvo: { perfil: 'ATENDENTE', unidadeId: 1 },
    esperado: true,
  },
  {
    ator: ator('GERENTE', 1),
    alvo: { perfil: 'COZINHA', unidadeId: 1 },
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
  {
    ator: ator('ATENDENTE', 1),
    alvo: { perfil: 'COZINHA', unidadeId: 1 },
    esperado: false,
  },
  {
    ator: ator('CLIENTE', null),
    alvo: { perfil: 'ATENDENTE', unidadeId: 1 },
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
    ator: ator('ADMIN', null),
    alvo: { perfil: 'ADMIN', unidadeId: null },
    esperado: true,
  },
  {
    ator: ator('GERENTE', 1),
    alvo: { perfil: 'ATENDENTE', unidadeId: 1 },
    esperado: true,
  },
  {
    ator: ator('GERENTE', 1),
    alvo: { perfil: 'CLIENTE', unidadeId: null },
    esperado: false,
  },
  {
    ator: ator('GERENTE', 2),
    alvo: { perfil: 'ATENDENTE', unidadeId: 1 },
    esperado: false,
  },
];

describe('Gestão de funcionários', () => {
  it('ADMIN gerencia ATENDENTE, COZINHA e GERENTE; GERENTE só ATENDENTE e COZINHA', () => {
    expect(perfisGerenciadosPor(ator('ADMIN', null))).toEqual([
      'ATENDENTE',
      'COZINHA',
      'GERENTE',
    ]);
    expect(perfisGerenciadosPor(ator('GERENTE', 1))).toEqual([
      'ATENDENTE',
      'COZINHA',
    ]);
    expect(perfisGerenciadosPor(ator('ATENDENTE', 1))).toEqual([]);
    expect(perfisGerenciadosPor(ator('CLIENTE', null))).toEqual([]);
  });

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
