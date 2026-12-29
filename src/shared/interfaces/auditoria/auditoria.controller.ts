import { Controller, Get, Query } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags, ApiUnprocessableEntityResponse } from '@nestjs/swagger';
import { ListarAuditoriaUseCase } from '../../app/listar-auditoria.use-case';
import { EnumPerfil } from '../../domain/perfil';
import { Autenticado } from '../auth/autenticado.decorator';
import { RespostaErroDto } from '../erros/resposta-erro.dto';
import { ListarAuditoriaDto } from './listar-auditoria.dto';
import { RegistroAuditoriaDto, RegistrosAuditoriaPaginadosDto } from './registro-auditoria.dto';

@ApiTags('auditoria')
@Controller('auditoria')
export class AuditoriaController {
  constructor(private readonly listarAuditoria: ListarAuditoriaUseCase) {}

  @Get()
  @Autenticado(EnumPerfil.ADMIN)
  @ApiOperation({
    summary: 'Lista o log de auditoria',
    description:
      'Só para ADMIN. Paginado, do registro mais recente para o mais antigo, com filtros opcionais. Registra a criação de pedido, a movimentação manual de estoque e a mudança de status do pedido pelo pagamento, com o usuário, a data e hora e o X-Request-Id da requisição. O log aceita apenas inclusão.',
  })
  @ApiOkResponse({ type: RegistrosAuditoriaPaginadosDto })
  @ApiUnprocessableEntityResponse({
    type: RespostaErroDto,
    description: 'Filtros inválidos (VALIDATION_ERROR)',
  })
  async listar(@Query() consulta: ListarAuditoriaDto): Promise<RegistrosAuditoriaPaginadosDto> {
    const resultado = await this.listarAuditoria.executar(consulta.paraFiltro(), consulta.paraPaginacao());

    return { ...resultado, itens: resultado.itens.map((registro) => RegistroAuditoriaDto.deRegistro(registro)) };
  }
}
