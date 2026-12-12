import { DadosCadastraisUnidade, Unidade } from './unidade';

const dados: DadosCadastraisUnidade = {
  nome: 'Raízes do Nordeste - Boa Viagem',
  endereco: 'Av. Boa Viagem, 1000',
  cidade: 'Recife',
  uf: 'PE',
  horarioFuncionamento: 'Seg a Sáb 7h-20h',
};

describe('Unidade', () => {
  it('nasce FECHADA, sem id e sem data de criação', () => {
    const unidade = Unidade.criar(dados);

    expect(unidade.situacao).toBe('FECHADA');
    expect(unidade.id).toBeUndefined();
    expect(unidade.criadoEm).toBeUndefined();
    expect(unidade.nome).toBe(dados.nome);
    expect(unidade.uf).toBe('PE');
  });

  it('restaura uma unidade com id, situação e data de criação', () => {
    const criadoEm = new Date('2026-12-12T10:00:00.000Z');
    const unidade = Unidade.restaurar({
      ...dados,
      id: 7,
      situacao: 'ABERTA',
      criadoEm,
    });

    expect(unidade.id).toBe(7);
    expect(unidade.situacao).toBe('ABERTA');
    expect(unidade.criadoEm).toBe(criadoEm);
    expect(unidade.cidade).toBe('Recife');
  });

  it('substitui os dados cadastrais sem mudar a situação', () => {
    const unidade = Unidade.restaurar({
      ...dados,
      id: 1,
      situacao: 'ABERTA',
      criadoEm: new Date(),
    });

    unidade.substituirDadosCadastrais({
      nome: 'Raízes do Nordeste - Aldeota',
      endereco: 'Rua Silva Paulet, 250',
      cidade: 'Fortaleza',
      uf: 'CE',
      horarioFuncionamento: 'Seg a Sex 7h-19h',
    });

    expect(unidade.nome).toBe('Raízes do Nordeste - Aldeota');
    expect(unidade.endereco).toBe('Rua Silva Paulet, 250');
    expect(unidade.cidade).toBe('Fortaleza');
    expect(unidade.uf).toBe('CE');
    expect(unidade.horarioFuncionamento).toBe('Seg a Sex 7h-19h');
    expect(unidade.situacao).toBe('ABERTA');
  });

  it('não é afetada por alterações no objeto de dados recebido', () => {
    const entrada = { ...dados };
    const unidade = Unidade.criar(entrada);

    entrada.nome = 'Outro nome';

    expect(unidade.nome).toBe(dados.nome);
  });

  it('recebe pedidos apenas quando está ABERTA (RN13)', () => {
    const unidade = Unidade.criar(dados);
    expect(unidade.podeReceberPedidos()).toBe(false);

    unidade.alterarSituacao('ABERTA');
    expect(unidade.podeReceberPedidos()).toBe(true);

    unidade.alterarSituacao('FECHADA');
    expect(unidade.podeReceberPedidos()).toBe(false);
  });
});
