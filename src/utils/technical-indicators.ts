/**
 * Pure functions for computing common technical indicators from a series of
 * closing prices, ordered oldest to newest.
 */

export function sma(closes: number[], period: number): number | null {
    if (closes.length < period) return null;
    const window = closes.slice(closes.length - period);
    return window.reduce((sum, value) => sum + value, 0) / period;
}

/** Returns the EMA series aligned to `closes` (first `period - 1` entries are null). */
export function emaSeries(closes: number[], period: number): (number | null)[] {
    if (closes.length < period) return closes.map(() => null);
    const k = 2 / (period + 1);
    const result: (number | null)[] = new Array(closes.length).fill(null);
    const seed = closes.slice(0, period).reduce((sum, value) => sum + value, 0) / period;
    result[period - 1] = seed;
    for (let i = period; i < closes.length; i++) {
        const prev = result[i - 1] as number;
        result[i] = closes[i] * k + prev * (1 - k);
    }
    return result;
}

export function ema(closes: number[], period: number): number | null {
    const series = emaSeries(closes, period);
    return series[series.length - 1];
}

export function rsi(closes: number[], period = 14): number | null {
    if (closes.length < period + 1) return null;

    const gains: number[] = [];
    const losses: number[] = [];
    for (let i = 1; i < closes.length; i++) {
        const change = closes[i] - closes[i - 1];
        gains.push(Math.max(change, 0));
        losses.push(Math.max(-change, 0));
    }

    let avgGain = gains.slice(0, period).reduce((sum, value) => sum + value, 0) / period;
    let avgLoss = losses.slice(0, period).reduce((sum, value) => sum + value, 0) / period;

    for (let i = period; i < gains.length; i++) {
        avgGain = (avgGain * (period - 1) + gains[i]) / period;
        avgLoss = (avgLoss * (period - 1) + losses[i]) / period;
    }

    if (avgLoss === 0) return 100;
    const rs = avgGain / avgLoss;
    return 100 - 100 / (1 + rs);
}

export interface MacdResult {
    macd: number;
    signal: number;
    histogram: number;
}

export function macd(closes: number[], fastPeriod = 12, slowPeriod = 26, signalPeriod = 9): MacdResult | null {
    if (closes.length < slowPeriod + signalPeriod) return null;

    const fastSeries = emaSeries(closes, fastPeriod);
    const slowSeries = emaSeries(closes, slowPeriod);

    const macdLine: number[] = [];
    for (let i = slowPeriod - 1; i < closes.length; i++) {
        macdLine.push((fastSeries[i] as number) - (slowSeries[i] as number));
    }

    const signalSeries = emaSeries(macdLine, signalPeriod);
    const signalValue = signalSeries[signalSeries.length - 1];
    if (signalValue === null) return null;

    const macdValue = macdLine[macdLine.length - 1];
    return {
        macd: macdValue,
        signal: signalValue,
        histogram: macdValue - signalValue
    };
}

export interface BollingerBandsResult {
    upper: number;
    middle: number;
    lower: number;
}

export function bollingerBands(closes: number[], period = 20, stdDevMultiplier = 2): BollingerBandsResult | null {
    if (closes.length < period) return null;

    const window = closes.slice(closes.length - period);
    const middle = window.reduce((sum, value) => sum + value, 0) / period;
    const variance = window.reduce((sum, value) => sum + (value - middle) ** 2, 0) / period;
    const stdDev = Math.sqrt(variance);

    return {
        upper: middle + stdDevMultiplier * stdDev,
        middle,
        lower: middle - stdDevMultiplier * stdDev
    };
}
