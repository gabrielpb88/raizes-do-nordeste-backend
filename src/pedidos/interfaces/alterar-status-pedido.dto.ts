import { ApiProperty } from '@nestjs/swagger';
import { IsIn, IsNotEmpty } from 'class-validator';
import type { StatusAlteravelPelaEquipe } from '../domain/pedido';
import { EnumStatusPedido, STATUS_ALTERAVEIS_PELA_EQUIPE } from '../domain/pedido';

export class AlterarStatusPedidoDto {
  @ApiProperty({
    enum: STATUS_ALTERAVEIS_PELA_EQUIPE,
    example: EnumStatusPedido.EM_PREPARO,
    description:
      'Próximo status do pedido: EM_PREPARO depois de PAGAMENTO_APROVADO, PRONTO depois de EM_PREPARO e ENTREGUE depois de PRONTO.',
  })
  @IsIn(STATUS_ALTERAVEIS_PELA_EQUIPE, { message: 'status deve ser EM_PREPARO, PRONTO ou ENTREGUE' })
  @IsNotEmpty({ message: 'status é obrigatório' })
  status!: StatusAlteravelPelaEquipe;
}
