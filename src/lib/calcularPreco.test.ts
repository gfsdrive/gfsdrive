import assert from 'node:assert/strict';
import { calcularPreco, getBandAtMinute, timeStringToMinutes } from './calcularPreco';

// Referência fixa: segunda-feira 23/11/2026 às 08:00 (semana sem feriados)
const AGORA_REF = new Date(2026, 10, 23, 8, 0, 0);
const band = (h: string) => getBandAtMinute(timeStringToMinutes(h));

// Faixas (áudio do Gil, 17/12)
assert.equal(band('00:00'), 'madrugada');
assert.equal(band('05:59'), 'madrugada');
assert.equal(band('06:00'), 'alta');
assert.equal(band('09:29'), 'alta');
assert.equal(band('09:30'), 'baixa');
assert.equal(band('11:30'), 'alta');
assert.equal(band('14:29'), 'alta');
assert.equal(band('14:30'), 'baixa');
assert.equal(band('17:29'), 'baixa');
assert.equal(band('17:30'), 'alta');
assert.equal(band('20:00'), 'alta_noturna');

// 1. Transporte, terça 10:00 (útil, baixa, R$ 2,50/km), 8 km em 20 min (= 15 min), base a 4 km: 20 + 15 + 6,25 = 41,25 -> R$ 41,50
{
  const r = calcularPreco({ servicoId: 'transporte_agendado', distanciaTrechoKm: 8, deslocamentoKm: 4, duracaoDeslocamentoMin: 20, dataSaida: '2026-11-24', horaSaida: '10:00', agora: AGORA_REF });
  assert.equal(r.sucesso, true);
  assert.equal(r.detalhamento.valorDeslocamento, 6.25);
  assert.equal(r.detalhamento.valorPrimeiraHora, 15);
  assert.equal(r.valorEstimado, 41.5);
}
// 2. Transporte, terça 10:00, 3 km em 10 min (= 15 min), base a 1 km: 7,50 + 15 = R$ 22,50
{
  const r = calcularPreco({ servicoId: 'transporte_agendado', distanciaTrechoKm: 3, deslocamentoKm: 1, duracaoDeslocamentoMin: 10, dataSaida: '2026-11-24', horaSaida: '10:00', agora: AGORA_REF });
  assert.equal(r.valorEstimado, 22.5);
}
// 3. Transporte, sábado 18:00 (especial, alta, R$ 4,00/km, R$ 80/h), 10 km em 25 min (= 30 min), base a 2 km: 40 + 40 + 2 = R$ 82,00
{
  const r = calcularPreco({ servicoId: 'transporte_agendado', distanciaTrechoKm: 10, deslocamentoKm: 2, duracaoDeslocamentoMin: 25, dataSaida: '2026-11-28', horaSaida: '18:00', agora: AGORA_REF });
  assert.equal(r.valorEstimado, 82);
}
// 4. Transporte, quarta 21:00 (noturno dia útil +30%), 10 km em 15 min: (30 + 15) x 1,30 = R$ 58,50
{
  const r = calcularPreco({ servicoId: 'transporte_agendado', distanciaTrechoKm: 10, deslocamentoKm: 1.5, duracaoDeslocamentoMin: 15, dataSaida: '2026-11-25', horaSaida: '21:00', agora: AGORA_REF });
  assert.equal(r.valorEstimado, 58.5);
}
// 5. Transporte, terça 08:00 (útil, alta, R$ 3,00/km), 70 km em 75 min: 210 + 75 = R$ 285,00
{
  const r = calcularPreco({ servicoId: 'transporte_agendado', distanciaTrechoKm: 70, deslocamentoKm: 1, duracaoDeslocamentoMin: 75, dataSaida: '2026-11-24', horaSaida: '08:00', agora: AGORA_REF });
  assert.equal(r.valorEstimado, 285);
}
// 6. Compromisso, quarta 09:40 às 11:10 (útil, baixa), 12 km: 30 + 1h30 x 60 = R$ 120,00
{
  const r = calcularPreco({ servicoId: 'compromisso', distanciaTrechoKm: 6, distanciaIdaVoltaKm: 12, deslocamentoKm: 1, dataSaida: '2026-11-25', horaSaida: '09:40', horaRetorno: '11:10', agora: AGORA_REF });
  assert.equal(r.detalhamento.valorTrajetoKm, 30);
  assert.equal(r.valorEstimado, 120);
}
// 7. Compromisso, sábado 12:00 às 14:00 (especial, alta), 10 km: 40 + 2 x 80 = R$ 200,00
{
  const r = calcularPreco({ servicoId: 'compromisso', distanciaTrechoKm: 5, distanciaIdaVoltaKm: 10, dataSaida: '2026-11-28', horaSaida: '12:00', horaRetorno: '14:00', agora: AGORA_REF });
  assert.equal(r.valorEstimado, 200);
}
// 8. Compromisso, quinta 20:30 às 21:30 (noturno útil +30%), 8 km: (24 + 60) x 1,30 = 109,20 -> R$ 109,50
{
  const r = calcularPreco({ servicoId: 'compromisso', distanciaTrechoKm: 4, distanciaIdaVoltaKm: 8, dataSaida: '2026-11-26', horaSaida: '20:30', horaRetorno: '21:30', agora: AGORA_REF });
  assert.equal(r.valorEstimado, 109.5);
}
// 9. Pedido para daqui a 3 horas: bloqueado pela antecedência
{
  const r = calcularPreco({ servicoId: 'transporte_agendado', distanciaTrechoKm: 8, dataSaida: '2026-11-23', horaSaida: '11:00', agora: AGORA_REF });
  assert.equal(r.bloqueadoAntecedencia, true);
  assert.equal(r.sucesso, false);
}
// 10. Madrugada, quarta 02:00 (R$ 3,50/km), 8 km em 15 min: 28 + 15 = R$ 43,00; sábado 05:00 (R$ 4,50/km): 36 + 20 = R$ 56,00
{
  const r = calcularPreco({ servicoId: 'transporte_agendado', distanciaTrechoKm: 8, duracaoDeslocamentoMin: 15, dataSaida: '2026-11-25', horaSaida: '02:00', agora: AGORA_REF });
  assert.equal(r.bloqueadoMadrugada, false);
  assert.equal(r.detalhamento.faixaKey, 'dia_util_madrugada');
  assert.equal(r.valorEstimado, 43);
  const s = calcularPreco({ servicoId: 'transporte_agendado', distanciaTrechoKm: 8, duracaoDeslocamentoMin: 15, dataSaida: '2026-11-28', horaSaida: '05:00', agora: AGORA_REF });
  assert.equal(s.valorEstimado, 56);
}
// 10b. Mínimo: dia útil R$ 15; após 20h dia útil 15 x 1,30 = R$ 19,50; fim de semana R$ 20; fim de semana após 20h 20 x 1,40 = R$ 28
{
  const base = { servicoId: 'transporte_agendado' as const, distanciaTrechoKm: 1, duracaoDeslocamentoMin: 5, agora: AGORA_REF };
  assert.equal(calcularPreco({ ...base, dataSaida: '2026-11-24', horaSaida: '10:00' }).valorEstimado, 15);
  assert.equal(calcularPreco({ ...base, dataSaida: '2026-11-24', horaSaida: '21:00' }).valorEstimado, 19.5);
  assert.equal(calcularPreco({ ...base, dataSaida: '2026-11-28', horaSaida: '10:00' }).valorEstimado, 20);
  assert.equal(calcularPreco({ ...base, dataSaida: '2026-11-28', horaSaida: '21:00' }).valorEstimado, 28);
  assert.equal(calcularPreco({ ...base, dataSaida: '2026-11-24', horaSaida: '03:00' }).valorEstimado, 30);
  assert.equal(calcularPreco({ ...base, dataSaida: '2026-11-28', horaSaida: '03:00' }).valorEstimado, 30);
}
// 10c. Quartos de hora (exemplos do Gil): 24 min = 30, 48 min = 45, 53 min = 60
for (const [fim, valor] of [['10:24', 30], ['10:48', 45], ['10:53', 60]] as const) {
  const r = calcularPreco({ servicoId: 'corporativo', distanciaTrechoKm: 0, distanciaIdaVoltaKm: 0, dataSaida: '2026-11-24', horaSaida: '10:00', horaRetorno: fim, agora: AGORA_REF });
  assert.equal(r.detalhamento.valorPrimeiraHora, valor);
}
// 11. Passeio, terça 10:00 às 16:00, 80 km (88 km com +10%) a R$ 2,50: 220 + 6h x 60 x 40% (144) = R$ 364,00
{
  const r = calcularPreco({ servicoId: 'passeios_viagens', distanciaTrechoKm: 40, distanciaIdaVoltaKm: 80, dataSaida: '2026-11-24', horaSaida: '10:00', horaRetorno: '16:00', agora: AGORA_REF });
  assert.equal(r.detalhamento.regraKey, 'passeio');
  assert.equal(r.detalhamento.valorPrimeiraHora, 144);
  assert.equal(r.valorEstimado, 364);
}
// 12. Viagem, sábado 08:00 às 19:00 (alta, R$ 4,00; fora do horário +40%), 222,2 km: (888,80 + 11h x 80 x 40% = 352) x 1,40 = 1737,12 -> R$ 1.737,50
{
  const r = calcularPreco({ servicoId: 'passeios_viagens', distanciaTrechoKm: 101, distanciaIdaVoltaKm: 202, dataSaida: '2026-11-28', horaSaida: '08:00', horaRetorno: '19:00', agora: AGORA_REF });
  assert.equal(r.detalhamento.regraKey, 'viagem');
  assert.equal(r.valorEstimado, 1737.5);
}
// 13. Viagem, quarta 07:00 às 19:00 (alta, R$ 3,00; fora do horário +30%), 220 km: (660 + 288) x 1,30 = 1232,40 -> R$ 1.232,50
{
  const r = calcularPreco({ servicoId: 'passeios_viagens', distanciaTrechoKm: 100, distanciaIdaVoltaKm: 200, dataSaida: '2026-11-25', horaSaida: '07:00', horaRetorno: '19:00', agora: AGORA_REF });
  assert.equal(r.valorEstimado, 1232.5);
}
// 14. Compromisso, sábado 10:00 às 11:00 (fim de semana, horário tranquilo R$ 3,00), 10 km: 30 + 80 = R$ 110,00
{
  const r = calcularPreco({ servicoId: 'compromisso', distanciaTrechoKm: 5, distanciaIdaVoltaKm: 10, dataSaida: '2026-11-28', horaSaida: '10:00', horaRetorno: '11:00', agora: AGORA_REF });
  assert.equal(r.valorEstimado, 110);
}
// 15. Quartos de hora (exemplos do Gil): 17 min = 15 min, 37 min = 30 min, 41 min = 45 min (Corporativo, terça 10:00, sem km)
for (const [fim, valor] of [['10:17', 15], ['10:37', 30], ['10:41', 45]] as const) {
  const r = calcularPreco({ servicoId: 'corporativo', distanciaTrechoKm: 0, distanciaIdaVoltaKm: 0, dataSaida: '2026-11-24', horaSaida: '10:00', horaRetorno: fim, agora: AGORA_REF });
  assert.equal(r.detalhamento.valorPrimeiraHora, valor);
}

// 16. Deslocamento só por km no Compromisso (base a 5,5 km, 15 min): 4 km x 2,50 = 10; 12 km + 1h: 30 + 60 + 10 = R$ 100,00
{
  const r = calcularPreco({ servicoId: 'compromisso', distanciaTrechoKm: 6, distanciaIdaVoltaKm: 12, deslocamentoKm: 5.5, duracaoBaseMin: 15, dataSaida: '2026-11-24', horaSaida: '10:00', horaRetorno: '11:00', agora: AGORA_REF });
  assert.equal(r.detalhamento.valorDeslocamento, 10);
  assert.equal(r.valorEstimado, 100);
}
// 17. Deslocamento no Passeio: km + 40% da hora pelo tempo (base a 5,5 km em 22 min; cobra 4/5,5 = 16 min = 15 min)
//     10 + 0,25 x 60 x 40% (6) = 16; passeio terça 10:00 às 16:00, 80 km: 364 + 16 = R$ 380,00
{
  const r = calcularPreco({ servicoId: 'passeios_viagens', distanciaTrechoKm: 40, distanciaIdaVoltaKm: 80, deslocamentoKm: 5.5, duracaoBaseMin: 22, dataSaida: '2026-11-24', horaSaida: '10:00', horaRetorno: '16:00', agora: AGORA_REF });
  assert.equal(r.detalhamento.valorDeslocamento, 16);
  assert.equal(r.valorEstimado, 380);
}

console.log('Todos os testes de preço passaram.');
