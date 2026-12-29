import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayNotEmpty,
  IsArray,
  IsDefined,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';
import { CpfValido } from '../../fidelidade/interfaces/cpf.decorator';
import { IdObrigatorio } from '../../shared/interfaces/validacao/id.decorator';
import { listarValores } from '../../shared/interfaces/validacao/listar-valores';
import { LIMITE_MAXIMO_BANCO } from '../../shared/interfaces/validacao/parse-id.pipe';
import type { DadosPedidoSolicitado } from '../app/criar-pedido.use-case';
import { EnumCanalPedido } from '../domain/pedido';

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
    enum: EnumCanalPedido,
    example: EnumCanalPedido.APP,
    description:
      'Canal de venda (RN01). CLIENTE logado: APP, WEB, PICKUP ou TOTEM. Equipe da unidade e ADMIN: BALCAO. Sem login: só TOTEM.',
  })
  @IsEnum(EnumCanalPedido, {
    message: `canalPedido deve ser ${listarValores(EnumCanalPedido)}`,
  })
  @IsNotEmpty({ message: 'canalPedido é obrigatório' })
  canalPedido!: EnumCanalPedido;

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

  @ApiPropertyOptional({
    example: '529.982.247-25',
    description:
      'Só no BALCAO: CPF do cliente com conta de fidelidade, para o pedido acumular pontos ou usar pontos no resgate (RN15).',
  })
  @IsOptional()
  @CpfValido('cpfCliente')
  cpfCliente?: string;

  @ApiPropertyOptional({
    example: 20,
    minimum: 1,
    description:
      'Pontos a resgatar, R$ 0,10 cada (RN10), sem passar do saldo nem do total. CLIENTE logado usa a própria conta; no BALCAO, a conta do cpfCliente. Se cobrir o total, o pedido nasce em PAGAMENTO_APROVADO.',
  })
  @IsOptional()
  @Max(LIMITE_MAXIMO_BANCO, { message: `pontosResgatados deve ser no máximo ${LIMITE_MAXIMO_BANCO}` })
  @Min(1, { message: 'pontosResgatados deve ser maior que zero' })
  @IsInt({ message: 'pontosResgatados deve ser um número inteiro' })
  pontosResgatados?: number;

  paraDadosPedido(): DadosPedidoSolicitado {
    return {
      unidadeId: this.unidadeId,
      canalPedido: this.canalPedido,
      cpfCliente: this.cpfCliente ?? null,
      pontosResgatados: this.pontosResgatados ?? 0,
      itens: this.itens.map((item) => ({
        produtoId: item.produtoId,
        quantidade: item.quantidade,
      })),
    };
  }
}
