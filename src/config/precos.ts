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
    /** Madrugada (áudio do Gil): "altíssima dinâmica", com valor do km próprio */
    madrugada: [['00:00', '05:59']] as [string, string][],
    /** Horários em que o simulador não calcula (nenhum por enquanto) */
    semAtendimentoSimulador: [] as [string, string][],
  },

  /** Valor por km */
  km: {
    util: { baixa: 2.5, alta: 3.0, madrugada: 3.5 },
    especial: { baixa: 3.0, alta: 4.0, madrugada: 4.5 },
  },

  /** Valor da hora trabalhada (áudio do Gil, 17/12): igual em qualquer horário */
  hora: { util: 60.0, especial: 80.0 },

  /** Tempo cobrado em quartos de hora, arredondado para o quarto mais próximo (17 min = 15; 37 min = 30; 41 min = 45) */
  fracaoMinutos: 15,

  /** A partir das 20h: acréscimo sobre o valor total da corrida */
  noturno: {
    acrescimo: { util: 0.3, especial: 0.4 },
  },

  /** Valor mínimo do Transporte Agendado (após 20h, soma o acréscimo noturno) */
  minimo: { util: 15.0, especial: 20.0, madrugada: 30.0 },

  /** Deslocamento do ponto base do Gil até o embarque */
  deslocamento: {
    enderecoBase: 'Rodovia do Sol, 2820 - Praia de Itaparica, Vila Velha - ES',
    franquiaKm: 1.5, // carência
  },

  /** Passeios e Viagens: km da tabela (pela faixa do horário) + 40% do valor da hora por hora trabalhada */
  passeiosViagens: {
    percentualDaHora: 0.4,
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
export const PRECO_A_PARTIR_HORA = PRECOS.hora.util;
