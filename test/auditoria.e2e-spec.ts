import { randomUUID } from 'node:crypto';
import { MovimentacaoRegistradaDto } from '../src/estoque/interfaces/movimentacao-estoque.dto';
import { PedidoDto } from '../src/pedidos/interfaces/pedido.dto';
import { ProdutoDto } from '../src/produtos/interfaces/produto.dto';
import { RegistrosAuditoriaPaginadosDto } from '../src/shared/interfaces/auditoria/registro-auditoria.dto';
import { RespostaErroDto } from '../src/shared/interfaces/erros/resposta-erro.dto';
import { UnidadeDto } from '../src/unidades/interfaces/unidade.dto';
import { Cenario, UsuarioDeTeste } from './apoio/cenario';

describe('Auditoria (e2e)', () => {
  let cenario: Cenario;
  let admin: UsuarioDeTeste;
  let cliente: UsuarioDeTeste;
  let unidade: UnidadeDto;
  let produto: ProdutoDto;

  function consultarAuditoria(filtros: string, token = admin.token) {
    return cenario.http().get(`/auditoria?${filtros}`).auth(token, { type: 'bearer' });
  }

  async function registrarEntrada(quantidade: number): Promise<MovimentacaoRegistradaDto> {
    const resposta = await cenario
      .http()
      .post('/estoque/movimentacoes')
      .auth(admin.token, { type: 'bearer' })
      .send({ unidadeId: unidade.id, produtoId: produto.id, tipo: 'ENTRADA', quantidade })
      .expect(201);

    return resposta.body as MovimentacaoRegistradaDto;
  }

  beforeAll(async () => {
    cenario = await Cenario.iniciar();
    admin = await cenario.criarAdmin();
    cliente = await cenario.criarCliente();
    unidade = await cenario.criarUnidade(admin.token);
    await cenario.abrirUnidade(admin.token, unidade.id);
    const categoria = await cenario.criarCategoria(admin.token);
    produto = await cenario.criarProduto(admin.token, categoria.id, { preco: 14.9 });
    await cenario
      .http()
      .patch(`/unidades/${unidade.id}/produtos/${produto.id}/ativo`)
      .auth(admin.token, { type: 'bearer' })
      .send({ ativo: true })
      .expect(200);
  });

  afterAll(() => cenario.encerrar());

  it('a criação do pedido é auditada com o usuário, os dados e o X-Request-Id da requisição', async () => {
    await registrarEntrada(5);
    const requestId = randomUUID();

    const resposta = await cenario
      .http()
      .post('/pedidos')
      .auth(cliente.token, { type: 'bearer' })
      .set('X-Request-Id', requestId)
      .send({ unidadeId: unidade.id, canalPedido: 'APP', itens: [{ produtoId: produto.id, quantidade: 2 }] })
      .expect(201);
    const pedido = resposta.body as PedidoDto;

    const auditoria = await consultarAuditoria(`entidade=pedido&entidadeId=${pedido.id}`).expect(200);

    expect((auditoria.body as RegistrosAuditoriaPaginadosDto).itens).toMatchObject([
      {
        usuarioId: cliente.id,
        acao: 'PEDIDO_CRIADO',
        entidade: 'pedido',
        entidadeId: String(pedido.id),
        requestId,
        dados: {
          unidadeId: unidade.id,
          canalPedido: 'APP',
          itens: [{ produtoId: produto.id, quantidade: 2 }],
          totalEmCentavos: 2980,
        },
      },
    ]);
  });

  it('a movimentação de estoque é auditada, e o pedido recusado por falta de estoque não deixa registro', async () => {
    const { id, saldo } = await registrarEntrada(1);

    const auditoria = await consultarAuditoria(`entidade=movimentacao_estoque&entidadeId=${id}`).expect(200);
    expect((auditoria.body as RegistrosAuditoriaPaginadosDto).itens).toMatchObject([
      {
        usuarioId: admin.id,
        acao: 'ESTOQUE_MOVIMENTADO',
        dados: { unidadeId: unidade.id, produtoId: produto.id, tipo: 'ENTRADA', quantidade: 1, saldo },
      },
    ]);

    const antes = await cenario.prisma.client.logAuditoria.count({ where: { acao: 'PEDIDO_CRIADO' } });
    await cenario
      .http()
      .post('/pedidos')
      .auth(cliente.token, { type: 'bearer' })
      .send({ unidadeId: unidade.id, canalPedido: 'APP', itens: [{ produtoId: produto.id, quantidade: saldo + 1 }] })
      .expect(409);
    expect(await cenario.prisma.client.logAuditoria.count({ where: { acao: 'PEDIDO_CRIADO' } })).toBe(antes);
  });

  it('o banco recusa alterar ou apagar registros do log', async () => {
    const entidadeId = String((await registrarEntrada(1)).id);

    await expect(
      cenario.prisma.client.$executeRaw`UPDATE log_auditoria SET acao = 'ALTERADO' WHERE entidade_id = ${entidadeId}`,
    ).rejects.toThrow(/apenas inclusão/);
    await expect(
      cenario.prisma.client.$executeRaw`DELETE FROM log_auditoria WHERE entidade_id = ${entidadeId}`,
    ).rejects.toThrow(/apenas inclusão/);
  });

  it('só o ADMIN consulta o log, e filtros inválidos geram 422', async () => {
    const semToken = await cenario.http().get('/auditoria').expect(401);
    expect(semToken.body).toMatchObject({ error: 'UNAUTHORIZED' });

    const doCliente = await consultarAuditoria('', cliente.token).expect(403);
    expect(doCliente.body).toMatchObject({ error: 'FORBIDDEN' });

    const invalido = await consultarAuditoria('acao=APAGADO&entidade=cupom').expect(422);
    expect((invalido.body as RespostaErroDto).details).toEqual([
      {
        field: 'acao',
        issue:
          'acao deve ser PEDIDO_CRIADO, ESTOQUE_MOVIMENTADO, STATUS_PEDIDO_ALTERADO, PEDIDO_CANCELADO, PONTOS_RESGATADOS, CONTA_FIDELIDADE_CONSULTADA, CONSENTIMENTO_REVOGADO, CLIENTE_ANONIMIZADO ou DADOS_PESSOAIS_CONSULTADOS',
      },
      {
        field: 'entidade',
        issue:
          'entidade deve ser pedido, movimentacao_estoque, movimento_pontos, conta_fidelidade, consentimento ou usuario',
      },
    ]);
  });
});
