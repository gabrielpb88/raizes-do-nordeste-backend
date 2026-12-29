import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional } from 'class-validator';
import { EnumAcaoAuditoria, EnumEntidadeAuditada, type FiltroAuditoria } from '../../domain/registro-auditoria';
import { ConsultaPaginadaDto } from '../paginacao/consulta-paginada.dto';
import { IdOpcional } from '../validacao/id.decorator';
import { listarValores } from '../validacao/listar-valores';

export class ListarAuditoriaDto extends ConsultaPaginadaDto {
  @ApiPropertyOptional({ enum: EnumAcaoAuditoria })
  @IsOptional()
  @IsEnum(EnumAcaoAuditoria, { message: `acao deve ser ${listarValores(EnumAcaoAuditoria)}` })
  acao?: EnumAcaoAuditoria;

  @ApiPropertyOptional({ enum: EnumEntidadeAuditada })
  @IsOptional()
  @IsEnum(EnumEntidadeAuditada, { message: `entidade deve ser ${listarValores(EnumEntidadeAuditada)}` })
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
