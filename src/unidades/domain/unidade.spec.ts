import { DadosCadastraisUnidade, Unidade } from './unidade';

const dados: DadosCadastraisUnidade = {
  nome: 'Raízes do Nordeste - Boa Viagem',
  endereco: 'Av. Boa Viagem, 1000',
  cidade: 'Recife',
  uf: 'PE',
  horarioFuncionamento: 'Seg a Sáb 7h-20h',
};

describe('Unidade', () => {
  it('nasce FECHADA e recebe pedidos apenas quando está ABERTA (RN13)', () => {
    const unidade = Unidade.criar(dados);

    expect(unidade.situacao).toBe('FECHADA');
    expect(unidade.podeReceberPedidos()).toBe(false);

    unidade.alterarSituacao('ABERTA');
    expect(unidade.podeReceberPedidos()).toBe(true);
  });
});
