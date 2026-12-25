import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional } from 'class-validator';
import { ConsultaPaginadaDto } from '../../shared/interfaces/paginacao/consulta-paginada.dto';
import { IdOpcional } from '../../shared/interfaces/validacao/id.decorator';
import type { ConsultaPedidos } from '../app/listar-pedidos.use-case';
import type { CanalPedido, StatusPedido } from '../domain/pedido';
import { CANAIS_PEDIDO, STATUS_PEDIDO } from '../domain/pedido';

function listarValores(valores: readonly string[]): string {
  return `${valores.slice(0, -1).join(', ')} ou ${valores.at(-1)}`;
}

export class ListarPedidosDto extends ConsultaPaginadaDto {
  @ApiPropertyOptional({
    example: 1,
    description: 'Unidade do pedido. Sem ele, a equipe vê a própria unidade e o ADMIN, a rede toda.',
  })
  @IdOpcional('unidadeId')
  unidadeId?: number;

  @ApiPropertyOptional({ enum: CANAIS_PEDIDO, example: 'TOTEM' })
  @IsOptional()
  @IsIn(CANAIS_PEDIDO, { message: `canalPedido deve ser ${listarValores(CANAIS_PEDIDO)}` })
  canalPedido?: CanalPedido;

  @ApiPropertyOptional({ enum: STATUS_PEDIDO, example: 'AGUARDANDO_PAGAMENTO' })
  @IsOptional()
  @IsIn(STATUS_PEDIDO, { message: `status deve ser ${listarValores(STATUS_PEDIDO)}` })
  status?: StatusPedido;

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
