import { Injectable } from '@nestjs/common';
import { FidelidadeDoTitular, ProgramaDeFidelidade } from '../../fidelidade/app/programa-de-fidelidade';
import { PedidoRepository } from '../../pedidos/domain/pedido.repository';
import { Auditoria } from '../../shared/app/auditoria';
import { UnitOfWork } from '../../shared/app/unit-of-work';
import { EnumAcaoAuditoria, EnumEntidadeAuditada } from '../../shared/domain/registro-auditoria';
import { ResumoDeRegistros } from '../../shared/domain/resumo-de-registros';
import { UsuarioAutenticado } from '../../shared/domain/usuario-autenticado';
import { Usuario } from '../domain/usuario';
import { BuscarUsuarioUseCase } from './buscar-usuario.use-case';

export interface DadosPessoaisDoTitular {
  usuario: Usuario;
  fidelidade: FidelidadeDoTitular;
  pedidos: ResumoDeRegistros;
}

@Injectable()
export class ConsultarDadosPessoaisUseCase {
  constructor(
    private readonly buscarUsuario: BuscarUsuarioUseCase,
    private readonly pedidos: PedidoRepository,
    private readonly fidelidade: ProgramaDeFidelidade,
    private readonly unitOfWork: UnitOfWork,
    private readonly auditoria: Auditoria,
  ) {}

  async executar(ator: UsuarioAutenticado): Promise<DadosPessoaisDoTitular> {
    const usuario = await this.buscarUsuario.executar(ator.id);
    const [fidelidade, pedidos] = await Promise.all([
      this.fidelidade.dadosDoTitular(ator.id),
      this.pedidos.resumirDoCliente(ator.id),
    ]);

    await this.unitOfWork.execute(() =>
      this.auditoria.registrar({
        usuarioId: ator.id,
        acao: EnumAcaoAuditoria.DADOS_PESSOAIS_CONSULTADOS,
        entidade: EnumEntidadeAuditada.USUARIO,
        entidadeId: ator.id,
        dados: {},
      }),
    );

    return { usuario, fidelidade, pedidos };
  }
}
