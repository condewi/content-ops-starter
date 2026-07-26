import { sma, ema, rsi, macd, bollingerBands } from '../../utils/technical-indicators';

const COINGECKO_URL = 'https://api.coingecko.com/api/v3/coins/bitcoin/market_chart?vs_currency=usd&days=250&interval=daily';

// Cached in-memory between invocations of a warm serverless function so we don't
// hammer CoinGecko every time a client polls (every 5 minutes).
const CACHE_TTL_MS = 4 * 60 * 1000;
let cache = { data: null, fetchedAt: 0 };

async function getIndicators() {
    const now = Date.now();
    if (cache.data && now - cache.fetchedAt < CACHE_TTL_MS) {
        return cache.data;
    }

    const response = await fetch(COINGECKO_URL);
    if (!response.ok) {
        throw new Error(`CoinGecko request failed with status ${response.status}`);
    }
    const json = await response.json();
    const closes = json.prices.map(([, price]) => price);

    const price = closes[closes.length - 1];
    const macdResult = macd(closes, 12, 26, 9);
    const bands = bollingerBands(closes, 20, 2);
    const sma50 = sma(closes, 50);
    const sma200 = sma(closes, 200);
    const ema12 = ema(closes, 12);
    const ema26 = ema(closes, 26);
    const rsi14 = rsi(closes, 14);

    const data = {
        price,
        updatedAt: new Date().toISOString(),
        movingAverages: {
            sma50,
            sma200,
            ema12,
            ema26,
            signal: sma50 !== null && sma200 !== null ? (sma50 > sma200 ? 'golden-cross' : 'death-cross') : null
        },
        rsi: {
            value: rsi14,
            signal: rsi14 === null ? null : rsi14 >= 70 ? 'overbought' : rsi14 <= 30 ? 'oversold' : 'neutral'
        },
        macd: macdResult
            ? {
                  ...macdResult,
                  signalTrend: macdResult.histogram >= 0 ? 'bullish' : 'bearish'
              }
            : null,
        bollingerBands: bands
            ? {
                  ...bands,
                  position: price >= bands.upper ? 'above-upper' : price <= bands.lower ? 'below-lower' : 'inside'
              }
            : null
    };

    cache = { data, fetchedAt: now };
    return data;
}

export default async function handler(req, res) {
    try {
        const data = await getIndicators();
        res.setHeader('Cache-Control', 's-maxage=240, stale-while-revalidate=60');
        res.status(200).json(data);
    } catch (err) {
        console.error(err);
        res.status(502).json({ error: 'Failed to fetch Bitcoin indicator data' });
    }
}
