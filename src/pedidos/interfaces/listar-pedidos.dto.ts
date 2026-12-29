import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional } from 'class-validator';
import { ConsultaPaginadaDto } from '../../shared/interfaces/paginacao/consulta-paginada.dto';
import { IdOpcional } from '../../shared/interfaces/validacao/id.decorator';
import { listarValores } from '../../shared/interfaces/validacao/listar-valores';
import type { ConsultaPedidos } from '../app/listar-pedidos.use-case';
import { EnumCanalPedido, EnumStatusPedido } from '../domain/pedido';

export class ListarPedidosDto extends ConsultaPaginadaDto {
  @ApiPropertyOptional({
    example: 1,
    description: 'Unidade do pedido. Sem ele, a equipe vê a própria unidade e o ADMIN, a rede toda.',
  })
  @IdOpcional('unidadeId')
  unidadeId?: number;

  @ApiPropertyOptional({ enum: EnumCanalPedido, example: EnumCanalPedido.TOTEM })
  @IsOptional()
  @IsEnum(EnumCanalPedido, { message: `canalPedido deve ser ${listarValores(EnumCanalPedido)}` })
  canalPedido?: EnumCanalPedido;

  @ApiPropertyOptional({ enum: EnumStatusPedido, example: EnumStatusPedido.AGUARDANDO_PAGAMENTO })
  @IsOptional()
  @IsEnum(EnumStatusPedido, { message: `status deve ser ${listarValores(EnumStatusPedido)}` })
  status?: EnumStatusPedido;

  paraConsulta(): ConsultaPedidos {
    return { unidadeId: this.unidadeId, canalPedido: this.canalPedido, status: this.status };
  }
}

export class ConsultarFilaDto extends ConsultaPaginadaDto {
  @ApiPropertyOptional({
    example: 1,
    description: 'Unidade da fila. Sem ele, a equipe vê a própria unidade e o ADMIN, a rede toda.',
  })
  @IdOpcional('unidadeId')
  unidadeId?: number;
}
