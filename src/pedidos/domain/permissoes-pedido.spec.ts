import { AcessoNegado } from '../../shared/domain/acesso-negado.error';
import { UsuarioAutenticado } from '../../shared/domain/usuario-autenticado';
import { LoginObrigatorio } from './login-obrigatorio.error';
import { CanalPedido } from './pedido';
import { clienteDoPedido, garantirPermissaoParaCriarPedido } from './permissoes-pedido';

const UNIDADE_ID = 1;

const cliente: UsuarioAutenticado = { id: 1, perfil: 'CLIENTE', unidadeId: null };
const atendente: UsuarioAutenticado = { id: 2, perfil: 'ATENDENTE', unidadeId: UNIDADE_ID };
const gerenteDeOutraUnidade: UsuarioAutenticado = { id: 3, perfil: 'GERENTE', unidadeId: 2 };
const cozinha: UsuarioAutenticado = { id: 4, perfil: 'COZINHA', unidadeId: UNIDADE_ID };
const admin: UsuarioAutenticado = { id: 5, perfil: 'ADMIN', unidadeId: null };

const casos: { descricao: string; ator: UsuarioAutenticado | null; canal: CanalPedido; erro?: unknown }[] = [
  { descricao: 'sem login no TOTEM', ator: null, canal: 'TOTEM' },
  { descricao: 'sem login no APP', ator: null, canal: 'APP', erro: LoginObrigatorio },
  { descricao: 'CLIENTE no PICKUP', ator: cliente, canal: 'PICKUP' },
  { descricao: 'CLIENTE no BALCAO', ator: cliente, canal: 'BALCAO', erro: AcessoNegado },
  { descricao: 'ATENDENTE no BALCAO da própria unidade', ator: atendente, canal: 'BALCAO' },
  { descricao: 'ATENDENTE no WEB', ator: atendente, canal: 'WEB', erro: AcessoNegado },
  { descricao: 'GERENTE no BALCAO de outra unidade', ator: gerenteDeOutraUnidade, canal: 'BALCAO', erro: AcessoNegado },
  { descricao: 'COZINHA no BALCAO', ator: cozinha, canal: 'BALCAO', erro: AcessoNegado },
  { descricao: 'ADMIN no BALCAO de qualquer unidade', ator: admin, canal: 'BALCAO' },
];

describe('garantirPermissaoParaCriarPedido', () => {
  for (const caso of casos) {
    it(`${caso.descricao}: ${caso.erro ? 'recusa' : 'permite'}`, () => {
      const verificar = () => garantirPermissaoParaCriarPedido(caso.ator, caso.canal, UNIDADE_ID);

      if (caso.erro) {
        expect(verificar).toThrow(caso.erro as new () => Error);
      } else {
        expect(verificar).not.toThrow();
      }
    });
  }

  it('só o CLIENTE vira dono do pedido', () => {
    expect(clienteDoPedido(cliente)).toBe(cliente.id);
    expect(clienteDoPedido(atendente)).toBeNull();
    expect(clienteDoPedido(null)).toBeNull();
  });
});
