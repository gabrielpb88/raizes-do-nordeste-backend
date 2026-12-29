import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional } from 'class-validator';
import type { EnumAcaoAuditoria, EnumEntidadeAuditada, FiltroAuditoria } from '../../domain/registro-auditoria';
import { ACOES_AUDITORIA, ENTIDADES_AUDITADAS } from '../../domain/registro-auditoria';
import { ConsultaPaginadaDto } from '../paginacao/consulta-paginada.dto';
import { IdOpcional } from '../validacao/id.decorator';

function listarValores(valores: readonly string[]): string {
  return `${valores.slice(0, -1).join(', ')} ou ${valores.at(-1)}`;
}

export class ListarAuditoriaDto extends ConsultaPaginadaDto {
  @ApiPropertyOptional({ enum: ACOES_AUDITORIA })
  @IsOptional()
  @IsIn(ACOES_AUDITORIA, { message: `acao deve ser ${listarValores(ACOES_AUDITORIA)}` })
  acao?: EnumAcaoAuditoria;

  @ApiPropertyOptional({ enum: ENTIDADES_AUDITADAS })
  @IsOptional()
  @IsIn(ENTIDADES_AUDITADAS, { message: `entidade deve ser ${listarValores(ENTIDADES_AUDITADAS)}` })
  entidade?: EnumEntidadeAuditada;

  @ApiPropertyOptional({ example: 1, description: 'Id do registro afetado, junto com entidade' })
  @IdOpcional('entidadeId')
  entidadeId?: number;

  @ApiPropertyOptional({ example: 1, description: 'Usuário que fez a requisição auditada' })
  @IdOpcional('usuarioId')
  usuarioId?: number;

  paraFiltro(): FiltroAuditoria {
    return {
      acao: this.acao,
      entidade: this.entidade,
      entidadeId: this.entidadeId === undefined ? undefined : String(this.entidadeId),
      usuarioId: this.usuarioId,
    };
  }
}
