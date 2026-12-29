import { Injectable } from '@nestjs/common';
import { BuscarProdutoUseCase } from '../../produtos/app/buscar-produto.use-case';
import { Auditoria } from '../../shared/app/auditoria';
import { UnitOfWork } from '../../shared/app/unit-of-work';
import { UsuarioAutenticado } from '../../shared/domain/usuario-autenticado';
import { BuscarUnidadeUseCase } from '../../unidades/app/buscar-unidade.use-case';
import { EstoqueInsuficiente } from '../domain/estoque-insuficiente.error';
import { EstoqueRepository } from '../domain/estoque.repository';
import { MovimentacaoEstoque, TipoMovimentacaoManual } from '../domain/movimentacao-estoque';
import { garantirPermissaoParaMovimentarEstoque } from '../domain/permissoes-estoque';
import { EnumAcaoAuditoria, EnumEntidadeAuditada } from '../../shared/domain/registro-auditoria';

export interface DadosMovimentacaoManual {
  unidadeId: number;
  produtoId: number;
  tipo: TipoMovimentacaoManual;
  quantidade: number;
}

export interface MovimentacaoRegistrada {
  movimentacao: MovimentacaoEstoque;
  saldo: number;
}

@Injectable()
export class RegistrarMovimentacaoEstoqueUseCase {
  constructor(
    private readonly estoque: EstoqueRepository,
    private readonly unitOfWork: UnitOfWork,
    private readonly buscarUnidade: BuscarUnidadeUseCase,
    private readonly buscarProduto: BuscarProdutoUseCase,
    private readonly auditoria: Auditoria,
  ) {}

  async executar(ator: UsuarioAutenticado, dados: DadosMovimentacaoManual): Promise<MovimentacaoRegistrada> {
    garantirPermissaoParaMovimentarEstoque(ator, dados.unidadeId);
    await this.buscarUnidade.executar(dados.unidadeId);
    await this.buscarProduto.executar(dados.produtoId);

    const movimentacao = MovimentacaoEstoque.criar({
      ...dados,
      usuarioId: ator.id,
      pedidoId: null,
    });

    return this.unitOfWork.execute(async () => {
      const saldo = movimentacao.aumentaOSaldo()
        ? await this.estoque.somarAoSaldo(movimentacao.unidadeId, movimentacao.produtoId, movimentacao.quantidade)
        : await this.estoque.subtrairDoSaldo(movimentacao.unidadeId, movimentacao.produtoId, movimentacao.quantidade);

      if (saldo === null) {
        throw new EstoqueInsuficiente(movimentacao.produtoId);
      }

      const salva = await this.estoque.salvarMovimentacao(movimentacao);

      await this.auditoria.registrar({
        usuarioId: ator.id,
        acao: EnumAcaoAuditoria.ESTOQUE_MOVIMENTADO,
        entidade: EnumEntidadeAuditada.MOVIMENTACAO_ESTOQUE,
        entidadeId: salva.id!,
        dados: {
          unidadeId: salva.unidadeId,
          produtoId: salva.produtoId,
          tipo: salva.tipo,
          quantidade: salva.quantidade,
          saldo,
        },
      });

      return { movimentacao: salva, saldo };
    });
  }
}
