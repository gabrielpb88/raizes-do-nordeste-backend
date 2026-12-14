import { AcessoNegado } from './acesso-negado.error';
import { garantirAcessoAUnidade, podeAcessarUnidade } from './escopo-unidade';
import { Perfil } from './perfil';
import { UsuarioAutenticado } from './usuario-autenticado';

const usuario = (
  perfil: Perfil,
  unidadeId: number | null,
): UsuarioAutenticado => ({ id: 1, perfil, unidadeId });

const casosDeAcesso: {
  perfil: Perfil;
  unidadeDoUsuario: number | null;
  unidadeAlvo: number;
  esperado: boolean;
}[] = [
  { perfil: 'ADMIN', unidadeDoUsuario: null, unidadeAlvo: 7, esperado: true },
  { perfil: 'GERENTE', unidadeDoUsuario: 7, unidadeAlvo: 7, esperado: true },
  { perfil: 'ATENDENTE', unidadeDoUsuario: 7, unidadeAlvo: 7, esperado: true },
  { perfil: 'COZINHA', unidadeDoUsuario: 7, unidadeAlvo: 7, esperado: true },
  { perfil: 'GERENTE', unidadeDoUsuario: 7, unidadeAlvo: 8, esperado: false },
  { perfil: 'ATENDENTE', unidadeDoUsuario: 7, unidadeAlvo: 8, esperado: false },
  {
    perfil: 'CLIENTE',
    unidadeDoUsuario: null,
    unidadeAlvo: 7,
    esperado: false,
  },
];

describe('Escopo por unidade (RN12)', () => {
  for (const {
    perfil,
    unidadeDoUsuario,
    unidadeAlvo,
    esperado,
  } of casosDeAcesso) {
    it(`${perfil} da unidade ${unidadeDoUsuario} acessando a unidade ${unidadeAlvo}: ${esperado}`, () => {
      expect(
        podeAcessarUnidade(usuario(perfil, unidadeDoUsuario), unidadeAlvo),
      ).toBe(esperado);
    });
  }

  it('lança AcessoNegado (403) fora da própria unidade', () => {
    expect(() => garantirAcessoAUnidade(usuario('GERENTE', 7), 8)).toThrow(
      AcessoNegado,
    );
    expect(() =>
      garantirAcessoAUnidade(usuario('GERENTE', 7), 7),
    ).not.toThrow();
  });
});
