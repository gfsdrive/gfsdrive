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
    // Áudio do Gil (17/12): alta 06:00-09:30, 11:30-14:30 e 17:30-20:00; baixa 09:30-11:30 e 14:30-17:30
    alta: [
      ['06:00', '09:29'],
      ['11:30', '14:29'],
      ['17:30', '19:59'],
    ] as [string, string][],
    baixa: [
      ['09:30', '11:29'],
      ['14:30', '17:29'],
    ] as [string, string][],
    noturno: { inicio: '20:00', fim: '23:59' },
    /** Madrugada: o simulador não calcula; o pedido vai para a agenda como "valor a confirmar". */
    semAtendimentoSimulador: [['00:00', '05:59']] as [string, string][],
  },

  /** Valor por km */
  km: {
    util: { baixa: 2.5, alta: 3.0 },
    especial: { baixa: 3.0, alta: 4.0 },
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
    acrescimoKm: { util: 0.3, especial: 0.4 }, // áudio do Gil: 30% dia útil, 40% fim de semana/feriado/greve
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
  /** Após a 1ª hora, cobra por hora cheia iniciada (1h10 = 2 horas) */
  fracaoMinutos: 60,
  fracaoDoValorHora: 1,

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
