import Decimal from 'decimal.js';

export const BigDec = Decimal.clone({
  precision: 1000,
  rounding: Decimal.ROUND_DOWN,
  toExpPos: 100000,
  toExpNeg: -100000,
});

export function scaleByPowerOfTen(d, n) {
  if (d.isZero() || n === 0) {
    return d;
  }
  return d.times(BigDec.pow(10, n));
}

export function integerPart(d) {
  return d.trunc();
}

export function fractionalPart(d) {
  return d.minus(d.trunc());
}

export function decimalScale(d) {
  return d.decimalPlaces();
}

export function decimalPrecision(d) {
  return d.precision(true);
}
