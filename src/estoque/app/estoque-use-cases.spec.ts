import { BuscarProdutoUseCase } from '../../produtos/app/buscar-produto.use-case';
import { Produto } from '../../produtos/domain/produto';
import { Auditoria, PaginaAuditoria } from '../../shared/app/auditoria';
import { UnitOfWork } from '../../shared/app/unit-of-work';
import { EventoAuditoria } from '../../shared/domain/registro-auditoria';
import { UsuarioAutenticado } from '../../shared/domain/usuario-autenticado';
import { BuscarUnidadeUseCase } from '../../unidades/app/buscar-unidade.use-case';
import { Unidade } from '../../unidades/domain/unidade';
import { EstoqueInsuficiente } from '../domain/estoque-insuficiente.error';
import { EstoqueRepository, PaginaMovimentacoes, PaginaSaldos } from '../domain/estoque.repository';
import { MovimentacaoEstoque } from '../domain/movimentacao-estoque';
import { RegistrarMovimentacaoEstoqueUseCase } from './registrar-movimentacao-estoque.use-case';

class AuditoriaEmMemoria extends Auditoria {
  readonly eventos: EventoAuditoria[] = [];

  registrar(evento: EventoAuditoria): Promise<void> {
    this.eventos.push(evento);

    return Promise.resolve();
  }

  listar(): Promise<PaginaAuditoria> {
    return Promise.resolve({ itens: [], total: 0 });
  }
}

class EstoqueRepositoryEmMemoria extends EstoqueRepository {
  readonly saldos = new Map<string, number>();
  readonly movimentacoes: MovimentacaoEstoque[] = [];

  somarAoSaldo(unidadeId: number, produtoId: number, quantidade: number): Promise<number> {
    const chave = `${unidadeId}:${produtoId}`;
    const saldo = (this.saldos.get(chave) ?? 0) + quantidade;
    this.saldos.set(chave, saldo);

    return Promise.resolve(saldo);
  }

  subtrairDoSaldo(unidadeId: number, produtoId: number, quantidade: number): Promise<number | null> {
    const chave = `${unidadeId}:${produtoId}`;
    const atual = this.saldos.get(chave) ?? 0;

    if (atual < quantidade) {
      return Promise.resolve(null);
    }

    this.saldos.set(chave, atual - quantidade);

    return Promise.resolve(atual - quantidade);
  }

  salvarMovimentacao(movimentacao: MovimentacaoEstoque): Promise<MovimentacaoEstoque> {
    const salva = MovimentacaoEstoque.restaurar({
      id: this.movimentacoes.length + 1,
      unidadeId: movimentacao.unidadeId,
      produtoId: movimentacao.produtoId,
      tipo: movimentacao.tipo,
      quantidade: movimentacao.quantidade,
      usuarioId: movimentacao.usuarioId,
      pedidoId: movimentacao.pedidoId,
      criadoEm: new Date(),
    });
    this.movimentacoes.push(salva);

    return Promise.resolve(salva);
  }

  listarSaldos(): Promise<PaginaSaldos> {
    return Promise.resolve({ itens: [], total: 0 });
  }

  listarMovimentacoes(): Promise<PaginaMovimentacoes> {
    return Promise.resolve({ itens: [], total: 0 });
  }
}

class UnitOfWorkImediata extends UnitOfWork {
  execute<T>(trabalho: () => Promise<T>): Promise<T> {
    return trabalho();
  }
}

const UNIDADE_ID = 10;
const PRODUTO_ID = 7;

const atendente: UsuarioAutenticado = {
  id: 4,
  perfil: 'ATENDENTE',
  unidadeId: UNIDADE_ID,
};

describe('RegistrarMovimentacaoEstoqueUseCase', () => {
  let estoque: EstoqueRepositoryEmMemoria;
  let auditoria: AuditoriaEmMemoria;
  let registrar: RegistrarMovimentacaoEstoqueUseCase;

  beforeEach(() => {
    estoque = new EstoqueRepositoryEmMemoria();
    auditoria = new AuditoriaEmMemoria();
    registrar = new RegistrarMovimentacaoEstoqueUseCase(
      estoque,
      new UnitOfWorkImediata(),
      {
        executar: (id: number) => Promise.resolve({ id } as Unidade),
      } as BuscarUnidadeUseCase,
      {
        executar: (id: number) => Promise.resolve({ id } as Produto),
      } as BuscarProdutoUseCase,
      auditoria,
    );
  });

  it('registra a entrada com o usuário, devolve o novo saldo e audita a movimentação', async () => {
    const resultado = await registrar.executar(atendente, {
      unidadeId: UNIDADE_ID,
      produtoId: PRODUTO_ID,
      tipo: 'ENTRADA',
      quantidade: 20,
    });

    expect(resultado.saldo).toBe(20);
    expect(resultado.movimentacao).toMatchObject({
      tipo: 'ENTRADA',
      quantidade: 20,
      usuarioId: atendente.id,
    });
    expect(auditoria.eventos).toEqual([
      {
        usuarioId: atendente.id,
        acao: 'ESTOQUE_MOVIMENTADO',
        entidade: 'movimentacao_estoque',
        entidadeId: resultado.movimentacao.id,
        dados: { unidadeId: UNIDADE_ID, produtoId: PRODUTO_ID, tipo: 'ENTRADA', quantidade: 20, saldo: 20 },
      },
    ]);
  });

  it('recusa a saída maior que o saldo, sem registrar a movimentação', async () => {
    await estoque.somarAoSaldo(UNIDADE_ID, PRODUTO_ID, 3);

    await expect(
      registrar.executar(atendente, {
        unidadeId: UNIDADE_ID,
        produtoId: PRODUTO_ID,
        tipo: 'SAIDA',
        quantidade: 4,
      }),
    ).rejects.toThrow(EstoqueInsuficiente);
    expect(estoque.saldos.get(`${UNIDADE_ID}:${PRODUTO_ID}`)).toBe(3);
    expect(estoque.movimentacoes).toHaveLength(0);
  });
});
