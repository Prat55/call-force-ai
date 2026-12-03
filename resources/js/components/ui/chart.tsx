import * as React from 'react';
import * as RechartsPrimitive from 'recharts';
import { cn } from '@/lib/utils';

const THEMES = { light: '', dark: '.dark' } as const;

export type ChartConfig = {
    [k in string]: {
        label?: React.ReactNode;
        icon?: React.ComponentType;
    } & (
        | { color?: string; theme?: never }
        | { color?: never; theme: Record<keyof typeof THEMES, string> }
    );
};

type ChartContextProps = {
    config: ChartConfig;
};

const ChartContext = React.createContext<ChartContextProps | null>(null);

function useChart() {
    const context = React.useContext(ChartContext);

    if (!context) {
        throw new Error('useChart must be used within a <ChartContainer />');
    }

    return context;
}

function ChartContainer({
    id,
    className,
    children,
    config,
    ...props
}: React.ComponentProps<'div'> & {
    config: ChartConfig;
    children: React.ComponentProps<
        typeof RechartsPrimitive.ResponsiveContainer
    >['children'];
}) {
    const uniqueId = React.useId();
    const chartId = `chart-${id || uniqueId.replace(/:/g, '')}`;

    return (
        <ChartContext.Provider value={{ config }}>
            <div
                data-slot="chart"
                data-chart={chartId}
                className={cn(
                    "[&_.recharts-cartesian-axis-tick_text]:fill-muted-foreground [&_.recharts-cartesian-grid_line[stroke='#ccc']]:stroke-border/50 [&_.recharts-curve.recharts-tooltip-cursor]:stroke-border [&_.recharts-rectangle.recharts-tooltip-cursor]:fill-muted aspect-video w-full text-xs [&_.recharts-dot[stroke='#fff']]:stroke-transparent [&_.recharts-layer]:outline-hidden [&_.recharts-sector]:outline-hidden [&_.recharts-surface]:outline-hidden",
                    className,
                )}
                {...props}
            >
                <ChartStyle id={chartId} config={config} />
                <RechartsPrimitive.ResponsiveContainer
                    width="100%"
                    height="100%"
                    minWidth={0}
                >
                    {children}
                </RechartsPrimitive.ResponsiveContainer>
            </div>
        </ChartContext.Provider>
    );
}

const ChartStyle = ({ id, config }: { id: string; config: ChartConfig }) => {
    const colorConfig = Object.entries(config).filter(
        ([, itemConfig]) => itemConfig.theme || itemConfig.color,
    );

    if (!colorConfig.length) {
        return null;
    }

    return (
        <style
            dangerouslySetInnerHTML={{
                __html: Object.entries(THEMES)
                    .map(
                        ([theme, prefix]) => `
${prefix} [data-chart=${id}] {
${colorConfig
    .map(([key, itemConfig]) => {
        const color =
            itemConfig.theme?.[theme as keyof typeof itemConfig.theme] ||
            itemConfig.color;
        return color ? `  --color-${key}: ${color};` : null;
    })
    .filter(Boolean)
    .join('\n')}
}
`,
                    )
                    .join('\n'),
            }}
        />
    );
};

const ChartTooltip = RechartsPrimitive.Tooltip;
const ChartLegend = RechartsPrimitive.Legend;

type TooltipPayloadItem = {
    name?: string | number;
    dataKey?: string | number;
    value?: number | string;
    color?: string;
    payload?: Record<string, unknown>;
};

function ChartTooltipContent({
    active,
    payload,
    label,
    className,
    indicator = 'dot',
    hideLabel = false,
}: {
    active?: boolean;
    payload?: TooltipPayloadItem[];
    label?: string | number;
    className?: string;
    indicator?: 'line' | 'dot' | 'dashed';
    hideLabel?: boolean;
}) {
    const { config } = useChart();

    if (!active || !payload?.length) {
        return null;
    }

    return (
        <div
            className={cn(
                'grid min-w-32 items-start gap-1.5 rounded-lg border border-border/50 bg-background px-2.5 py-1.5 text-xs shadow-xl',
                className,
            )}
        >
            {!hideLabel && label !== undefined && (
                <div className="font-medium text-foreground">{label}</div>
            )}
            <div className="grid gap-1.5">
                {payload.map((item, index) => {
                    const key = String(item.dataKey ?? item.name ?? index);
                    const itemConfig = config[key];
                    const indicatorColor =
                        item.color ||
                        (typeof item.payload?.fill === 'string'
                            ? item.payload.fill
                            : undefined);

                    return (
                        <div
                            key={key}
                            className="flex w-full items-center justify-between gap-2"
                        >
                            <div className="flex items-center gap-1.5">
                                <span
                                    className={cn(
                                        'shrink-0 rounded-[2px]',
                                        indicator === 'dot' && 'size-2.5',
                                        indicator === 'line' && 'h-2.5 w-1',
                                        indicator === 'dashed' && 'h-2.5 w-0 border border-dashed',
                                    )}
                                    style={{ backgroundColor: indicatorColor }}
                                />
                                <span className="text-muted-foreground">
                                    {itemConfig?.label ?? item.name ?? key}
                                </span>
                            </div>
                            {item.value !== undefined && (
                                <span className="font-mono font-medium tabular-nums text-foreground">
                                    {typeof item.value === 'number'
                                        ? key.includes('dollars')
                                            ? `$${item.value.toLocaleString('en-US', {
                                                  minimumFractionDigits: 2,
                                                  maximumFractionDigits: 2,
                                              })}`
                                            : item.value.toLocaleString('en-US')
                                        : item.value}
                                </span>
                            )}
                        </div>
                    );
                })}
            </div>
        </div>
    );
}

type LegendPayloadItem = {
    value?: string;
    dataKey?: string | number;
    color?: string;
};

function ChartLegendContent({
    payload,
    className,
}: {
    payload?: LegendPayloadItem[];
    className?: string;
}) {
    const { config } = useChart();

    if (!payload?.length) {
        return null;
    }

    return (
        <div className={cn('flex items-center justify-center gap-4 pt-3', className)}>
            {payload.map((item) => {
                const key = String(item.dataKey ?? item.value ?? '');
                const itemConfig = config[key];

                return (
                    <div key={key} className="flex items-center gap-1.5 text-xs">
                        <span
                            className="size-2 shrink-0 rounded-[2px]"
                            style={{ backgroundColor: item.color }}
                        />
                        <span className="text-muted-foreground">
                            {itemConfig?.label ?? item.value}
                        </span>
                    </div>
                );
            })}
        </div>
    );
}

export {
    ChartContainer,
    ChartLegend,
    ChartLegendContent,
    ChartStyle,
    ChartTooltip,
    ChartTooltipContent,
};
