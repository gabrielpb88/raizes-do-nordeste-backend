import { AcessoNegado } from '../../shared/domain/acesso-negado.error';
import { UsuarioAutenticado } from '../../shared/domain/usuario-autenticado';
import { LoginObrigatorio } from './login-obrigatorio.error';
import { ItemPedido } from './item-pedido';
import { EnumCanalPedido, Pedido, StatusAlteravelPelaEquipe } from './pedido';
import {
  clienteDoPedido,
  EscopoDosPedidos,
  escopoDaConsultaDePedidos,
  escopoDaFilaDaCozinha,
  garantirPermissaoParaAlterarStatus,
  garantirPermissaoParaConsultarPedido,
  garantirPermissaoParaCriarPedido,
} from './permissoes-pedido';

const UNIDADE_ID = 1;

const cliente: UsuarioAutenticado = { id: 1, perfil: 'CLIENTE', unidadeId: null };
const atendente: UsuarioAutenticado = { id: 2, perfil: 'ATENDENTE', unidadeId: UNIDADE_ID };
const gerenteDeOutraUnidade: UsuarioAutenticado = { id: 3, perfil: 'GERENTE', unidadeId: 2 };
const cozinha: UsuarioAutenticado = { id: 4, perfil: 'COZINHA', unidadeId: UNIDADE_ID };
const admin: UsuarioAutenticado = { id: 5, perfil: 'ADMIN', unidadeId: null };

const casos: { descricao: string; ator: UsuarioAutenticado | null; canal: EnumCanalPedido; erro?: unknown }[] = [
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

const casosDeEscopo: {
  descricao: string;
  ator: UsuarioAutenticado;
  unidadeId?: number;
  escopo?: EscopoDosPedidos;
}[] = [
  {
    descricao: 'CLIENTE vê só os próprios',
    ator: cliente,
    unidadeId: 2,
    escopo: { unidadeId: 2, clienteId: cliente.id },
  },
  { descricao: 'ADMIN sem filtro vê a rede toda', ator: admin, escopo: { unidadeId: undefined } },
  { descricao: 'COZINHA sem filtro vê a própria unidade', ator: cozinha, escopo: { unidadeId: UNIDADE_ID } },
  { descricao: 'GERENTE filtrando outra unidade', ator: gerenteDeOutraUnidade, unidadeId: UNIDADE_ID },
];

describe('escopoDaConsultaDePedidos', () => {
  for (const caso of casosDeEscopo) {
    it(caso.descricao, () => {
      const consultar = () => escopoDaConsultaDePedidos(caso.ator, caso.unidadeId);

      if (caso.escopo) {
        expect(consultar()).toEqual(caso.escopo);
      } else {
        expect(consultar).toThrow(AcessoNegado);
      }
    });
  }

  it('a fila da cozinha recusa o CLIENTE', () => {
    expect(() => escopoDaFilaDaCozinha(cliente)).toThrow(AcessoNegado);
    expect(escopoDaFilaDaCozinha(cozinha)).toEqual({ unidadeId: UNIDADE_ID });
  });
});

const pedidoDoCliente = Pedido.restaurar({
  id: 1,
  unidadeId: UNIDADE_ID,
  canalPedido: 'APP',
  clienteId: cliente.id,
  registradoPorId: cliente.id,
  itens: [ItemPedido.restaurar({ produtoId: 1, nome: 'Cuscuz', quantidade: 1, precoUnitarioEmCentavos: 1000 })],
  status: 'AGUARDANDO_PAGAMENTO',
  subtotalEmCentavos: 1000,
  descontoEmCentavos: 0,
  totalEmCentavos: 1000,
  pontosResgatados: 0,
  motivoCancelamento: null,
  canceladoEm: null,
  criadoEm: new Date(),
  atualizadoEm: new Date(),
});

const outroCliente: UsuarioAutenticado = { id: 9, perfil: 'CLIENTE', unidadeId: null };

const casosDeConsulta: { descricao: string; ator: UsuarioAutenticado; permitido: boolean }[] = [
  { descricao: 'o próprio CLIENTE', ator: cliente, permitido: true },
  { descricao: 'outro CLIENTE', ator: outroCliente, permitido: false },
  { descricao: 'COZINHA da unidade', ator: cozinha, permitido: true },
  { descricao: 'GERENTE de outra unidade', ator: gerenteDeOutraUnidade, permitido: false },
];

describe('garantirPermissaoParaConsultarPedido', () => {
  for (const caso of casosDeConsulta) {
    it(`${caso.descricao}: ${caso.permitido ? 'permite' : 'recusa'}`, () => {
      const verificar = () => garantirPermissaoParaConsultarPedido(caso.ator, pedidoDoCliente);

      if (caso.permitido) {
        expect(verificar).not.toThrow();
      } else {
        expect(verificar).toThrow(AcessoNegado);
      }
    });
  }
});

const casosDeStatus: {
  descricao: string;
  ator: UsuarioAutenticado;
  status: StatusAlteravelPelaEquipe;
  permitido: boolean;
}[] = [
  { descricao: 'COZINHA marca EM_PREPARO', ator: cozinha, status: 'EM_PREPARO', permitido: true },
  { descricao: 'COZINHA marca ENTREGUE', ator: cozinha, status: 'ENTREGUE', permitido: false },
  { descricao: 'ATENDENTE marca ENTREGUE', ator: atendente, status: 'ENTREGUE', permitido: true },
  { descricao: 'ATENDENTE marca PRONTO', ator: atendente, status: 'PRONTO', permitido: false },
  {
    descricao: 'GERENTE de outra unidade marca PRONTO',
    ator: gerenteDeOutraUnidade,
    status: 'PRONTO',
    permitido: false,
  },
  { descricao: 'ADMIN marca PRONTO em qualquer unidade', ator: admin, status: 'PRONTO', permitido: true },
];

describe('garantirPermissaoParaAlterarStatus', () => {
  for (const caso of casosDeStatus) {
    it(`${caso.descricao}: ${caso.permitido ? 'permite' : 'recusa'}`, () => {
      const verificar = () => garantirPermissaoParaAlterarStatus(caso.ator, pedidoDoCliente, caso.status);

      if (caso.permitido) {
        expect(verificar).not.toThrow();
      } else {
        expect(verificar).toThrow(AcessoNegado);
      }
    });
  }
});
