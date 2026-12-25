import { EventoAuditoria, FiltroAuditoria, RegistroAuditoria } from '../domain/registro-auditoria';
import { Paginacao } from './paginacao';

export interface PaginaAuditoria {
  itens: RegistroAuditoria[];
  total: number;
}

export abstract class Auditoria {
  abstract registrar(evento: EventoAuditoria): Promise<void>;

  abstract listar(filtro: FiltroAuditoria, paginacao: Paginacao): Promise<PaginaAuditoria>;
}
