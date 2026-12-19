import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { ArrayNotEmpty, IsArray, IsDefined, IsIn, IsInt, IsNotEmpty, Max, Min, ValidateNested } from 'class-validator';
import { IdObrigatorio } from '../../shared/interfaces/validacao/id.decorator';
import { LIMITE_MAXIMO_BANCO } from '../../shared/interfaces/validacao/parse-id.pipe';
import type { DadosPedidoSolicitado } from '../app/criar-pedido.use-case';
import type { CanalPedido } from '../domain/pedido';
import { CANAIS_PEDIDO } from '../domain/pedido';

export class ItemSolicitadoDto {
  @ApiProperty({ example: 1 })
  @IdObrigatorio('produtoId')
  produtoId!: number;

  @ApiProperty({ example: 2, minimum: 1, maximum: LIMITE_MAXIMO_BANCO })
  @Max(LIMITE_MAXIMO_BANCO, { message: `quantidade deve ser no máximo ${LIMITE_MAXIMO_BANCO}` })
  @Min(1, { message: 'quantidade deve ser maior que zero' })
  @IsInt({ message: 'quantidade deve ser um número inteiro' })
  @IsNotEmpty({ message: 'quantidade é obrigatória' })
  quantidade!: number;
}

export class CriarPedidoDto {
  @ApiProperty({ example: 1 })
  @IdObrigatorio('unidadeId')
  unidadeId!: number;

  @ApiProperty({
    enum: CANAIS_PEDIDO,
    example: 'APP',
    description:
      'Canal de venda (RN01). CLIENTE logado: APP, WEB, PICKUP ou TOTEM. Equipe da unidade e ADMIN: BALCAO. Sem login: só TOTEM.',
  })
  @IsIn(CANAIS_PEDIDO, {
    message: `canalPedido deve ser ${CANAIS_PEDIDO.slice(0, -1).join(', ')} ou ${CANAIS_PEDIDO.at(-1)}`,
  })
  @IsNotEmpty({ message: 'canalPedido é obrigatório' })
  canalPedido!: CanalPedido;

  @ApiProperty({
    type: [ItemSolicitadoDto],
    description:
      'Itens do pedido. Preços enviados são ignorados: o servidor usa o preço do cardápio (RN02). O mesmo produto repetido tem as quantidades somadas.',
  })
  @ValidateNested({
    each: true,
    message: 'cada item deve ser um objeto com produtoId e quantidade',
  })
  @Type(() => ItemSolicitadoDto)
  @ArrayNotEmpty({ message: 'itens deve ter pelo menos um item' })
  @IsArray({ message: 'itens deve ser uma lista' })
  @IsDefined({ message: 'itens é obrigatório' })
  itens!: ItemSolicitadoDto[];

  paraDadosPedido(): DadosPedidoSolicitado {
    return {
      unidadeId: this.unidadeId,
      canalPedido: this.canalPedido,
      itens: this.itens.map((item) => ({
        produtoId: item.produtoId,
        quantidade: item.quantidade,
      })),
    };
  }
}
