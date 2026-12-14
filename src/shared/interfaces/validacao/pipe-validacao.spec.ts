import { UnprocessableEntityException } from '@nestjs/common';
import { Type } from 'class-transformer';
import { IsInt, IsString, Min, ValidateNested } from 'class-validator';
import { CadastrarClienteDto } from '../../../usuarios/interfaces/cadastrar-cliente.dto';
import { criarPipeValidacao } from './pipe-validacao';

class ItemDto {
  @IsInt({ message: 'quantidade deve ser um número inteiro' })
  @Min(1, { message: 'quantidade deve ser maior ou igual a 1' })
  quantidade!: number;
}

class PedidoDto {
  @IsString({ message: 'canalPedido deve ser um texto' })
  canalPedido!: string;

  @ValidateNested({ each: true })
  @Type(() => ItemDto)
  itens!: ItemDto[];
}

const clienteSemNome = { email: 'maria@email.com.br', senha: 'Cuscuz@2026' };

const primeiroProblemaPorCampo = [
  {
    descricao: 'nome ausente',
    corpo: clienteSemNome,
    problema: 'nome é obrigatório',
  },
  {
    descricao: 'nome numérico',
    corpo: { ...clienteSemNome, nome: 7 },
    problema: 'nome deve ser um texto',
  },
  {
    descricao: 'nome com 101 caracteres',
    corpo: { ...clienteSemNome, nome: 'a'.repeat(101) },
    problema: 'nome deve ter no máximo 100 caracteres',
  },
];

describe('criarPipeValidacao', () => {
  const pipe = criarPipeValidacao();
  const metadados = { type: 'body' as const, metatype: PedidoDto };

  it('recusa com 422 e lista os campos inválidos, inclusive os aninhados', async () => {
    const promessa = pipe.transform(
      { itens: [{ quantidade: 2 }, { quantidade: 0 }] },
      metadados,
    );

    await expect(promessa).rejects.toBeInstanceOf(UnprocessableEntityException);
    await promessa.catch((erro: UnprocessableEntityException) => {
      expect(erro.getResponse()).toEqual({
        error: 'VALIDATION_ERROR',
        message: 'Invalid request data.',
        details: [
          { field: 'canalPedido', issue: 'canalPedido deve ser um texto' },
          {
            field: 'itens.1.quantidade',
            issue: 'quantidade deve ser maior ou igual a 1',
          },
        ],
      });
    });
  });

  it('descarta campos não declarados no DTO, como um preço enviado pelo cliente', async () => {
    const resultado: unknown = await pipe.transform(
      { canalPedido: 'APP', itens: [{ quantidade: 1, preco: 0.01 }], total: 0 },
      metadados,
    );

    expect(resultado).toEqual({
      canalPedido: 'APP',
      itens: [{ quantidade: 1 }],
    });
    expect(resultado).toBeInstanceOf(PedidoDto);
  });

  for (const { descricao, corpo, problema } of primeiroProblemaPorCampo) {
    it(`informa só o primeiro problema de cada campo (${descricao})`, async () => {
      const erro: unknown = await pipe
        .transform(corpo, { type: 'body', metatype: CadastrarClienteDto })
        .catch((e: UnprocessableEntityException) => e);

      expect((erro as UnprocessableEntityException).getResponse()).toEqual({
        error: 'VALIDATION_ERROR',
        message: 'Invalid request data.',
        details: [{ field: 'nome', issue: problema }],
      });
    });
  }
});
