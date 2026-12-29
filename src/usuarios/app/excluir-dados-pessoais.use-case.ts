import { Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { ProgramaDeFidelidade } from '../../fidelidade/app/programa-de-fidelidade';
import { PedidoRepository } from '../../pedidos/domain/pedido.repository';
import { Auditoria } from '../../shared/app/auditoria';
import { UnitOfWork } from '../../shared/app/unit-of-work';
import { UsuarioAutenticado } from '../../shared/domain/usuario-autenticado';
import { garantirPermissaoParaExcluirDados } from '../domain/exclusao-de-dados';
import { PasswordHasher } from '../domain/password-hasher';
import { PedidosEmAndamento } from '../domain/pedidos-em-andamento.error';
import { SenhaAtualIncorreta } from '../domain/senha-atual-incorreta.error';
import { UsuarioRepository } from '../domain/usuario.repository';
import { BuscarUsuarioUseCase } from './buscar-usuario.use-case';
import { EnumAcaoAuditoria, EnumEntidadeAuditada } from '../../shared/domain/registro-auditoria';

@Injectable()
export class ExcluirDadosPessoaisUseCase {
  constructor(
    private readonly usuarios: UsuarioRepository,
    private readonly buscarUsuario: BuscarUsuarioUseCase,
    private readonly passwordHasher: PasswordHasher,
    private readonly pedidos: PedidoRepository,
    private readonly fidelidade: ProgramaDeFidelidade,
    private readonly unitOfWork: UnitOfWork,
    private readonly auditoria: Auditoria,
  ) {}

  async executar(ator: UsuarioAutenticado, senha: string): Promise<void> {
    garantirPermissaoParaExcluirDados(ator);

    const usuario = await this.buscarUsuario.executar(ator.id);

    if (!(await this.passwordHasher.verify(senha, usuario.senhaHash))) {
      throw new SenhaAtualIncorreta();
    }

    if (await this.pedidos.possuiPedidoEmAndamento(ator.id)) {
      throw new PedidosEmAndamento();
    }

    usuario.anonimizar(await this.passwordHasher.hash(randomUUID()));

    await this.unitOfWork.execute(async () => {
      await this.usuarios.salvar(usuario);
      const resultado = await this.fidelidade.anonimizarTitular(ator.id);

      await this.auditoria.registrar({
        usuarioId: ator.id,
        acao: EnumAcaoAuditoria.CLIENTE_ANONIMIZADO,
        entidade: EnumEntidadeAuditada.USUARIO,
        entidadeId: ator.id,
        dados: { ...resultado },
      });
    });
  }
}
