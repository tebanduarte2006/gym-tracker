import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  kgToLbs, inputToKg, fmtWeight, parseDecimal, fmtDuration, fmtHourMin,
  normalizeKey, fmtDateShort, fmtDateLong, tsToDatetimeLocal
} from '../js/format.js';

test('kgToLbs redondea a 1 decimal', () => {
  assert.equal(kgToLbs(29.483), 65);
  assert.equal(kgToLbs(0), 0);
  assert.equal(kgToLbs(undefined), null);
  assert.equal(kgToLbs('x'), null);
});

test('inputToKg convierte lbs y respeta kg', () => {
  assert.equal(inputToKg(100, 'lbs'), 45.359);
  assert.equal(inputToKg(100, 'kg'), 100);
  assert.ok(Number.isNaN(inputToKg('abc', 'kg')));
  assert.ok(Number.isNaN(inputToKg(-5, 'kg')));
});

test('roundtrip lbs → kg → lbs es estable', () => {
  for (const lbs of [2.5, 5, 10, 25, 45, 65, 135, 225, 315]) {
    assert.equal(kgToLbs(inputToKg(lbs, 'lbs')), lbs);
  }
});

test('roundtrip kg → kg vía display no pierde el valor guardado', () => {
  const kg = inputToKg(12.5, 'kg');
  assert.equal(kg, 12.5);
  assert.equal(kgToLbs(kg), 27.6);
});

test('parseDecimal acepta coma y punto', () => {
  assert.equal(parseDecimal('12,5'), 12.5);
  assert.equal(parseDecimal('12.5'), 12.5);
  assert.equal(parseDecimal(' 8 '), 8);
  assert.ok(Number.isNaN(parseDecimal('')));
});

test('fmtWeight muestra — sin dato', () => {
  assert.equal(fmtWeight(null), '—');
  assert.equal(fmtWeight(29.483), '65');
});

test('fmtDuration', () => {
  assert.equal(fmtDuration(0), '00:00');
  assert.equal(fmtDuration(61_000), '01:01');
  assert.equal(fmtDuration(3_661_000), '1:01:01');
  assert.equal(fmtDuration(-5), '0:00');
});

test('fmtHourMin', () => {
  assert.equal(fmtHourMin(0), '0m');
  assert.equal(fmtHourMin(45 * 60_000), '45m');
  assert.equal(fmtHourMin(95 * 60_000), '1h 35m');
});

test('normalizeKey quita acentos y case', () => {
  assert.equal(normalizeKey('Tríceps'), 'triceps');
  assert.equal(normalizeKey('  CUÁDRICEPS '), 'cuadriceps');
  assert.equal(normalizeKey(null), '');
  assert.equal(normalizeKey('Legs  A'), normalizeKey('legs a'));
});

test('fmtDateShort', () => {
  assert.equal(fmtDateShort('2026-07-28T12:00:00'), '28 jul');
  assert.equal(fmtDateShort(null), '');
});

test('tsToDatetimeLocal produce formato input datetime-local', () => {
  const s = tsToDatetimeLocal(new Date(2026, 6, 28, 9, 5).getTime());
  assert.equal(s, '2026-07-28T09:05');
});

test('fmtDate*: una fecha sin hora NO se corre un día en zonas UTC-x', () => {
  // "2026-04-07" se parsea como UTC en la especificación; en Bogotá (UTC−5)
  // new Date(iso).getDate() devolvía 6. Debe leerse como fecha local.
  assert.equal(fmtDateShort('2026-04-07'), '7 abr');
  assert.equal(fmtDateLong('2026-04-07'), '7 abr 2026');
  // Con hora completa se sigue respetando la zona local del dispositivo.
  assert.equal(fmtDateLong('2026-04-07T13:46:05.247Z').endsWith('2026'), true);
});
