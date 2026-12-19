import { SaldosPaginadosDto } from '../src/estoque/interfaces/saldo-em-estoque.dto';
import { PedidoDto } from '../src/pedidos/interfaces/pedido.dto';
import { CategoriaDto } from '../src/produtos/interfaces/categoria.dto';
import { ProdutoDto } from '../src/produtos/interfaces/produto.dto';
import { RespostaErroDto } from '../src/shared/interfaces/erros/resposta-erro.dto';
import { UnidadeDto } from '../src/unidades/interfaces/unidade.dto';
import { Cenario, UsuarioDeTeste } from './apoio/cenario';

const ID_INEXISTENTE = 2147483647;

describe('Pedidos (e2e)', () => {
  let cenario: Cenario;
  let admin: UsuarioDeTeste;
  let unidade: UnidadeDto;
  let outraUnidade: UnidadeDto;
  let unidadeFechada: UnidadeDto;
  let gerente: UsuarioDeTeste;
  let atendente: UsuarioDeTeste;
  let cozinha: UsuarioDeTeste;
  let cliente: UsuarioDeTeste;
  let categoria: CategoriaDto;

  function pedir(dados: Record<string, unknown>, token?: string) {
    const requisicao = cenario.http().post('/pedidos');

    return (token ? requisicao.auth(token, { type: 'bearer' }) : requisicao).send(dados);
  }

  async function produtoNoCardapio(saldo: number, preco = 10): Promise<ProdutoDto> {
    const produto = await cenario.criarProduto(admin.token, categoria.id, { preco });

    await cenario
      .http()
      .post('/estoque/movimentacoes')
      .auth(gerente.token, { type: 'bearer' })
      .send({ unidadeId: unidade.id, produtoId: produto.id, tipo: 'ENTRADA', quantidade: saldo })
      .expect(201);
    await cenario
      .http()
      .patch(`/unidades/${unidade.id}/produtos/${produto.id}/ativo`)
      .auth(gerente.token, { type: 'bearer' })
      .send({ ativo: true })
      .expect(200);

    return produto;
  }

  async function consultarSaldo(produtoId: number): Promise<number> {
    const resposta = await cenario
      .http()
      .get(`/estoque?unidadeId=${unidade.id}&produtoId=${produtoId}`)
      .auth(gerente.token, { type: 'bearer' })
      .expect(200);

    return (resposta.body as SaldosPaginadosDto).itens[0].saldo;
  }

  function contarPedidos(): Promise<number> {
    return cenario.prisma.client.pedido.count({ where: { unidadeId: unidade.id } });
  }

  beforeAll(async () => {
    cenario = await Cenario.iniciar();
    admin = await cenario.criarAdmin();
    unidade = await cenario.criarUnidade(admin.token);
    outraUnidade = await cenario.criarUnidade(admin.token);
    unidadeFechada = await cenario.criarUnidade(admin.token);
    await cenario.abrirUnidade(admin.token, unidade.id);
    await cenario.abrirUnidade(admin.token, outraUnidade.id);
    gerente = await cenario.criarFuncionario(admin.token, 'GERENTE', unidade.id);
    atendente = await cenario.criarFuncionario(admin.token, 'ATENDENTE', unidade.id);
    cozinha = await cenario.criarFuncionario(admin.token, 'COZINHA', unidade.id);
    cliente = await cenario.criarCliente();
    categoria = await cenario.criarCategoria(admin.token);
  });

  afterAll(() => cenario.encerrar());

  it('CLIENTE pede pelo APP: preços do cardápio, itens repetidos somados, estoque baixado e histórico registrado', async () => {
    const cuscuz = await produtoNoCardapio(10, 14.9);
    const suco = await produtoNoCardapio(10, 7.5);

    const resposta = await pedir(
      {
        unidadeId: unidade.id,
        canalPedido: 'APP',
        total: 0.01,
        itens: [
          { produtoId: cuscuz.id, quantidade: 1, precoUnitario: 0.01 },
          { produtoId: suco.id, quantidade: 1 },
          { produtoId: cuscuz.id, quantidade: 2 },
        ],
      },
      cliente.token,
    ).expect(201);

    const pedido = resposta.body as PedidoDto;
    expect(pedido).toMatchObject({
      unidadeId: unidade.id,
      clienteId: cliente.id,
      canalPedido: 'APP',
      status: 'AGUARDANDO_PAGAMENTO',
      itens: [
        { produtoId: cuscuz.id, quantidade: 3, precoUnitario: 14.9, valorTotal: 44.7 },
        { produtoId: suco.id, quantidade: 1, precoUnitario: 7.5, valorTotal: 7.5 },
      ],
      subtotal: 52.2,
      desconto: 0,
      total: 52.2,
    });
    expect(await consultarSaldo(cuscuz.id)).toBe(7);
    expect(await consultarSaldo(suco.id)).toBe(9);

    const historico = await cenario.prisma.client.pedidoStatusHistorico.findMany({ where: { pedidoId: pedido.id } });
    expect(historico).toMatchObject([
      { statusAnterior: null, statusNovo: 'AGUARDANDO_PAGAMENTO', usuarioId: cliente.id },
    ]);

    const saidas = await cenario.prisma.client.movimentacaoEstoque.findMany({
      where: { pedidoId: pedido.id },
      orderBy: { produtoId: 'asc' },
    });
    expect(saidas).toMatchObject([
      { produtoId: cuscuz.id, tipo: 'SAIDA', quantidade: 3, usuarioId: cliente.id },
      { produtoId: suco.id, tipo: 'SAIDA', quantidade: 1, usuarioId: cliente.id },
    ]);
  });

  it('TOTEM sem login registra o pedido sem cliente', async () => {
    const produto = await produtoNoCardapio(5);

    const resposta = await pedir({
      unidadeId: unidade.id,
      canalPedido: 'TOTEM',
      itens: [{ produtoId: produto.id, quantidade: 2 }],
    }).expect(201);

    expect(resposta.body).toMatchObject({ clienteId: null, canalPedido: 'TOTEM', total: 20 });
  });

  it('ATENDENTE registra pedido no BALCAO da própria unidade, sem cliente', async () => {
    const produto = await produtoNoCardapio(5);

    const resposta = await pedir(
      {
        unidadeId: unidade.id,
        canalPedido: 'BALCAO',
        itens: [{ produtoId: produto.id, quantidade: 1 }],
      },
      atendente.token,
    ).expect(201);

    const pedido = resposta.body as PedidoDto;
    expect(pedido).toMatchObject({ clienteId: null, canalPedido: 'BALCAO' });

    const registro = await cenario.prisma.client.pedido.findUniqueOrThrow({ where: { id: pedido.id } });
    expect(registro.registradoPorId).toBe(atendente.id);
  });

  describe('validação (RN01)', () => {
    const casosInvalidos = [
      { descricao: 'sem canalPedido', corpo: {}, campo: 'canalPedido', issue: 'canalPedido é obrigatório' },
      {
        descricao: 'canalPedido fora da lista',
        corpo: { canalPedido: 'DRIVE' },
        campo: 'canalPedido',
        issue: 'canalPedido deve ser APP, TOTEM, BALCAO, PICKUP ou WEB',
      },
      {
        descricao: 'sem itens',
        corpo: { canalPedido: 'TOTEM', itens: [] },
        campo: 'itens',
        issue: 'itens deve ter pelo menos um item',
      },
      {
        descricao: 'quantidade zero',
        corpo: { canalPedido: 'TOTEM', itens: [{ produtoId: 1, quantidade: 0 }] },
        campo: 'itens.0.quantidade',
        issue: 'quantidade deve ser maior que zero',
      },
      {
        descricao: 'quantidade acima do maior inteiro do banco',
        corpo: { canalPedido: 'TOTEM', itens: [{ produtoId: 1, quantidade: 2147483648 }] },
        campo: 'itens.0.quantidade',
        issue: 'quantidade deve ser no máximo 2147483647',
      },
    ];

    for (const caso of casosInvalidos) {
      it(`${caso.descricao} gera 422 sem registrar o pedido`, async () => {
        const antes = await contarPedidos();

        const resposta = await pedir({
          unidadeId: unidade.id,
          itens: [{ produtoId: 1, quantidade: 1 }],
          ...caso.corpo,
        }).expect(422);

        const erro = resposta.body as RespostaErroDto;
        expect(erro).toMatchObject({ error: 'VALIDATION_ERROR', path: '/pedidos' });
        expect(erro.details).toContainEqual({ field: caso.campo, issue: caso.issue });
        expect(await contarPedidos()).toBe(antes);
      });
    }
  });

  describe('autenticação e permissão', () => {
    it('canal APP sem login gera 401 LOGIN_OBRIGATORIO', async () => {
      const produto = await produtoNoCardapio(1);

      const resposta = await pedir({
        unidadeId: unidade.id,
        canalPedido: 'APP',
        itens: [{ produtoId: produto.id, quantidade: 1 }],
      }).expect(401);

      expect(resposta.body).toMatchObject({ error: 'LOGIN_OBRIGATORIO' });
    });

    it('token inválido gera 401 mesmo no TOTEM', async () => {
      const resposta = await pedir(
        { unidadeId: unidade.id, canalPedido: 'TOTEM', itens: [{ produtoId: 1, quantidade: 1 }] },
        'token-invalido',
      ).expect(401);

      expect(resposta.body).toMatchObject({ error: 'UNAUTHORIZED' });
    });

    const casosProibidos = [
      { descricao: 'CLIENTE no BALCAO', ator: () => cliente, canal: 'BALCAO', unidade: () => unidade },
      { descricao: 'ATENDENTE pelo APP', ator: () => atendente, canal: 'APP', unidade: () => unidade },
      { descricao: 'GERENTE em outra unidade', ator: () => gerente, canal: 'BALCAO', unidade: () => outraUnidade },
      { descricao: 'COZINHA', ator: () => cozinha, canal: 'BALCAO', unidade: () => unidade },
    ];

    for (const caso of casosProibidos) {
      it(`${caso.descricao} gera 403 ACESSO_NEGADO`, async () => {
        const resposta = await pedir(
          { unidadeId: caso.unidade().id, canalPedido: caso.canal, itens: [{ produtoId: 1, quantidade: 1 }] },
          caso.ator().token,
        ).expect(403);

        expect(resposta.body).toMatchObject({ error: 'ACESSO_NEGADO' });
      });
    }
  });

  describe('unidade e produtos', () => {
    it('unidade inexistente gera 404', async () => {
      const resposta = await pedir(
        { unidadeId: ID_INEXISTENTE, canalPedido: 'APP', itens: [{ produtoId: 1, quantidade: 1 }] },
        cliente.token,
      ).expect(404);

      expect(resposta.body).toMatchObject({ error: 'UNIDADE_NAO_ENCONTRADA' });
    });

    it('produto inexistente gera 404', async () => {
      const resposta = await pedir(
        { unidadeId: unidade.id, canalPedido: 'APP', itens: [{ produtoId: ID_INEXISTENTE, quantidade: 1 }] },
        cliente.token,
      ).expect(404);

      expect(resposta.body).toMatchObject({ error: 'PRODUTO_NAO_ENCONTRADO' });
    });

    it('unidade fechada gera 409 UNIDADE_FECHADA (RN13)', async () => {
      const produto = await produtoNoCardapio(1);

      const resposta = await pedir(
        { unidadeId: unidadeFechada.id, canalPedido: 'APP', itens: [{ produtoId: produto.id, quantidade: 1 }] },
        cliente.token,
      ).expect(409);

      expect(resposta.body).toMatchObject({ error: 'UNIDADE_FECHADA' });
    });

    it('produto fora do cardápio da unidade gera 409 PRODUTO_INDISPONIVEL (RN03)', async () => {
      const produto = await cenario.criarProduto(admin.token, categoria.id);

      const resposta = await pedir(
        { unidadeId: unidade.id, canalPedido: 'APP', itens: [{ produtoId: produto.id, quantidade: 1 }] },
        cliente.token,
      ).expect(409);

      expect(resposta.body).toMatchObject({ error: 'PRODUTO_INDISPONIVEL' });
    });
  });

  describe('estoque (RN04)', () => {
    it('saldo insuficiente em um dos itens gera 409 ESTOQUE_INSUFICIENTE e nada é registrado', async () => {
      const comSaldo = await produtoNoCardapio(5);
      const semSaldo = await produtoNoCardapio(1);
      const antes = await contarPedidos();

      const resposta = await pedir(
        {
          unidadeId: unidade.id,
          canalPedido: 'APP',
          itens: [
            { produtoId: comSaldo.id, quantidade: 2 },
            { produtoId: semSaldo.id, quantidade: 2 },
          ],
        },
        cliente.token,
      ).expect(409);

      expect(resposta.body).toMatchObject({
        error: 'ESTOQUE_INSUFICIENTE',
        message: `Estoque insuficiente para o produto ${semSaldo.id}.`,
      });
      expect(await consultarSaldo(comSaldo.id)).toBe(5);
      expect(await consultarSaldo(semSaldo.id)).toBe(1);
      expect(await contarPedidos()).toBe(antes);
    });

    it('dois pedidos simultâneos pelo último item: um é registrado e o outro recebe 409', async () => {
      const produto = await produtoNoCardapio(1);
      const dados = { unidadeId: unidade.id, canalPedido: 'TOTEM', itens: [{ produtoId: produto.id, quantidade: 1 }] };

      const respostas = await Promise.all([pedir(dados), pedir(dados)]);

      expect(respostas.map((resposta) => resposta.status).sort()).toEqual([201, 409]);
      expect(await consultarSaldo(produto.id)).toBe(0);
    });
  });
});
