import { Injectable } from '@nestjs/common';
import { FiltroAuditoria, RegistroAuditoria } from '../domain/registro-auditoria';
import { Auditoria } from './auditoria';
import { montarResultadoPaginado, Paginacao, ResultadoPaginado } from './paginacao';

@Injectable()
export class ListarAuditoriaUseCase {
  constructor(private readonly auditoria: Auditoria) {}

  async executar(filtro: FiltroAuditoria, paginacao: Paginacao): Promise<ResultadoPaginado<RegistroAuditoria>> {
    const { itens, total } = await this.auditoria.listar(filtro, paginacao);

    return montarResultadoPaginado(itens, total, paginacao);
  }
}
