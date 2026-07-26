import * as React from 'react';
import classNames from 'classnames';

import { getDataAttrs } from '../../../utils/get-data-attrs';
import Section from '../Section';
import TitleBlock from '../../blocks/TitleBlock';

const REFRESH_INTERVAL_MS = 5 * 60 * 1000;

const SIGNAL_LABELS = {
    'golden-cross': { label: 'Golden Cross (Bullish)', tone: 'positive' },
    'death-cross': { label: 'Death Cross (Bearish)', tone: 'negative' },
    overbought: { label: 'Overbought', tone: 'negative' },
    oversold: { label: 'Oversold', tone: 'positive' },
    neutral: { label: 'Neutral', tone: 'neutral' },
    bullish: { label: 'Bullish', tone: 'positive' },
    bearish: { label: 'Bearish', tone: 'negative' },
    'above-upper': { label: 'Above Upper Band', tone: 'negative' },
    'below-lower': { label: 'Below Lower Band', tone: 'positive' },
    inside: { label: 'Inside Bands', tone: 'neutral' }
};

function formatUsd(value) {
    if (value === null || value === undefined) return '—';
    return value.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 2 });
}

function formatNumber(value, digits = 2) {
    if (value === null || value === undefined) return '—';
    return value.toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits });
}

function SignalBadge({ signal }) {
    const info = SIGNAL_LABELS[signal];
    if (!info) return null;
    return (
        <span
            className={classNames('inline-block', 'rounded-full', 'px-3', 'py-1', 'text-xs', 'font-medium', {
                'bg-green-100 text-green-800': info.tone === 'positive',
                'bg-red-100 text-red-800': info.tone === 'negative',
                'bg-gray-100 text-gray-800': info.tone === 'neutral'
            })}
        >
            {info.label}
        </span>
    );
}

function IndicatorCard({ title, children, signal }) {
    return (
        <div className="sb-card h-full flex flex-col gap-3 p-6">
            <div className="flex items-center justify-between gap-2">
                <h3 className="text-lg font-semibold">{title}</h3>
                {signal && <SignalBadge signal={signal} />}
            </div>
            <div className="flex flex-col gap-1 text-sm">{children}</div>
        </div>
    );
}

function Row({ label, value }) {
    return (
        <div className="flex items-center justify-between">
            <span className="opacity-70">{label}</span>
            <span className="font-medium">{value}</span>
        </div>
    );
}

export default function BitcoinIndicatorSection(props) {
    const { elementId, colors, backgroundImage, title, styles = {} } = props;
    const [data, setData] = React.useState(null);
    const [error, setError] = React.useState(null);

    React.useEffect(() => {
        let cancelled = false;

        async function load() {
            try {
                const response = await fetch('/api/bitcoin-indicators');
                if (!response.ok) throw new Error('Request failed');
                const json = await response.json();
                if (!cancelled) {
                    setData(json);
                    setError(null);
                }
            } catch (err) {
                if (!cancelled) setError('Unable to load Bitcoin indicator data right now.');
            }
        }

        load();
        const intervalId = setInterval(load, REFRESH_INTERVAL_MS);
        return () => {
            cancelled = true;
            clearInterval(intervalId);
        };
    }, []);

    return (
        <Section
            elementId={elementId}
            className="sb-component-bitcoin-indicator-section"
            colors={colors}
            backgroundImage={backgroundImage}
            styles={styles?.self}
            {...getDataAttrs(props)}
        >
            <div className="w-full flex flex-col gap-8">
                {title && <TitleBlock {...title} />}

                <div className="flex flex-wrap items-baseline gap-4">
                    <span className="text-4xl sm:text-5xl font-bold">{formatUsd(data?.price)}</span>
                    {data?.updatedAt && (
                        <span className="text-sm opacity-60">Updated {new Date(data.updatedAt).toLocaleTimeString()} · refreshes every 5 minutes</span>
                    )}
                </div>

                {error && <p className="text-red-600">{error}</p>}

                {!data && !error && <p className="opacity-70">Loading Bitcoin indicators…</p>}

                {data && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                        <IndicatorCard title="Moving Averages" signal={data.movingAverages?.signal}>
                            <Row label="SMA (50)" value={formatUsd(data.movingAverages?.sma50)} />
                            <Row label="SMA (200)" value={formatUsd(data.movingAverages?.sma200)} />
                            <Row label="EMA (12)" value={formatUsd(data.movingAverages?.ema12)} />
                            <Row label="EMA (26)" value={formatUsd(data.movingAverages?.ema26)} />
                        </IndicatorCard>

                        <IndicatorCard title="RSI (14)" signal={data.rsi?.signal}>
                            <Row label="Value" value={formatNumber(data.rsi?.value)} />
                        </IndicatorCard>

                        <IndicatorCard title="MACD (12, 26, 9)" signal={data.macd?.signalTrend}>
                            <Row label="MACD" value={formatNumber(data.macd?.macd)} />
                            <Row label="Signal" value={formatNumber(data.macd?.signal)} />
                            <Row label="Histogram" value={formatNumber(data.macd?.histogram)} />
                        </IndicatorCard>

                        <IndicatorCard title="Bollinger Bands (20, 2)" signal={data.bollingerBands?.position}>
                            <Row label="Upper" value={formatUsd(data.bollingerBands?.upper)} />
                            <Row label="Middle" value={formatUsd(data.bollingerBands?.middle)} />
                            <Row label="Lower" value={formatUsd(data.bollingerBands?.lower)} />
                        </IndicatorCard>
                    </div>
                )}
            </div>
        </Section>
    );
}
