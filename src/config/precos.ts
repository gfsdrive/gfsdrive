/**
 * Tabela oficial de valores da GFS Drive Service.
 * Todos os preços do site saem deste arquivo.
 *
 * Tipo de dia:
 *  - "util": segunda a sexta
 *  - "especial": sábado, domingo, feriado (config/feriados.ts) ou dia de greve (diasDeGreve)
 * Faixa: "baixa" ou "alta" demanda. A partir das 20h vale a "alta" + acréscimo noturno.
 */
export const PRECOS = {
  antecedenciaMinimaHoras: 6,

  /** Datas de greve (AAAA-MM-DD). Nesses dias vale a tabela de fim de semana/feriado. */
  diasDeGreve: [] as string[],

  faixas: {
    alta: [
      ['05:00', '09:30'],
      ['11:30', '14:50'], // confirmado na foto da tabela (dia útil e fim de semana)
      ['17:00', '19:59'],
    ] as [string, string][],
    baixa: [
      ['09:31', '11:29'],
      ['14:51', '16:59'],
    ] as [string, string][],
    noturno: { inicio: '20:00', fim: '23:59' },
    /** Madrugada: o simulador não calcula; o pedido vai para a agenda como "valor a confirmar". */
    semAtendimentoSimulador: [['00:00', '04:59']] as [string, string][],
  },

  /** Valor por km */
  km: {
    util: { baixa: 2.0, alta: 3.5 },
    especial: { baixa: 3.5, alta: 5.0 },
  },

  /** Valor da hora */
  hora: {
    util: { baixa: 45.0, alta: 60.0 },
    especial: { baixa: 60.0, alta: 80.0 },
  },

  /** Serviços cobrados por hora: acréscimo sobre o valor do km da dinâmica */
  acrescimoKmServicoPorHora: {
    util: { baixa: 0.2, alta: 0.4 },
    especial: { baixa: 0.3, alta: 0.4 },
  },

  /** A partir das 20h */
  noturno: {
    acrescimoKm: 0.4,
    acrescimoHora: { util: 0.4, especial: 0.3 }, // confirmado: 40% dia útil, 30% fim de semana/feriado/greve
  },

  /** Valor mínimo do Transporte Agendado */
  minimo: { util: 15.0, especialOuNoturno: 20.0 },

  /** Deslocamento do ponto base do Gil até o embarque */
  deslocamento: {
    enderecoBase: 'Av. Antônio Gil Veloso, 440 - Praia da Costa, Vila Velha - ES',
    franquiaKm: 1.5, // carência
  },

  /** Transporte Agendado com trajeto acima de 1 hora: % do valor da hora por hora iniciada além da primeira */
  transporteAcimaDeUmaHora: { percentualDaHora: 0.4 },

  /** Serviços por hora */
  tempoMinimoMinutos: 60,
  fracaoMinutos: 30,
  /** Cada 30 min após a 1ª hora = esta fração do valor da hora da dinâmica */
  fracaoDoValorHora: 0.5,

  /**
   * Passeios e Viagens: hora trabalhada + km percorrido (sem tabela de alta/baixa demanda).
   * Fora do horário 06:00 às 18:00: acréscimo sobre o valor total.
   */
  passeiosViagens: {
    hora: { util: 60.0, especial: 80.0 },
    km: { util: 3.0, especial: 4.0 },
    horario: { inicio: '06:00', fim: '18:00' },
    acrescimoForaHorario: { util: 0.3, especial: 0.4 },
  },

  passeio: { limiteKm: 150 },
  viagem: { acimaDeKm: 150, alertaAcimaDeHoras: 8 },

  arredondamentoDistanciaPasseioViagem: 0.1, // +10% na distância
  arredondamentoValorFinalPara: 0.5, // sempre para cima
};

/** Menor valor por km e por hora (usado no "a partir de") */
export const PRECO_A_PARTIR_KM = PRECOS.km.util.baixa;
export const PRECO_A_PARTIR_HORA = PRECOS.hora.util.baixa;
