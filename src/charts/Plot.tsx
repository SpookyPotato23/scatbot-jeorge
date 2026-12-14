import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { useReducedMotion } from 'motion/react'
import { Fade } from '../animations/Motion'
type Point = { label: string; value?: number; detail?: string; average?: number }
type Props = {
  points: Point[]
  name: string
  limit?: number
  unit?: string
  line?: boolean
  compact?: boolean
  average?: boolean
}
export function Plot({
  points,
  name,
  limit,
  unit = '',
  line = false,
  compact = false,
  average = false,
}: Props) {
  const reduce = useReducedMotion()
  const ink = 'var(--accent)'
  const common = { dataKey: 'value', animationDuration: 280, isAnimationActive: !reduce }
  const tick = { fill: 'var(--muted)', fontSize: 11 }
  return (
    <div className="plot" role="group" aria-label={name}>
      <ResponsiveContainer
        width="100%"
        height={compact ? 146 : 184}
        minWidth={0}
        initialDimension={{ width: 290, height: compact ? 146 : 184 }}
      >
        <ComposedChart data={points} margin={{ left: 0, top: 10, right: 10, bottom: 0 }}>
          <CartesianGrid stroke="var(--line)" vertical={false} strokeDasharray="3 4" />
          <XAxis
            dataKey="label"
            axisLine={false}
            tickLine={false}
            tick={tick}
            tickMargin={9}
            minTickGap={9}
            interval={points.length <= 7 ? 0 : 'preserveStartEnd'}
            padding={line ? { left: 12, right: 12 } : undefined}
          />
          <YAxis
            width={unit ? 44 : 25}
            tick={tick}
            axisLine={false}
            tickLine={false}
            allowDecimals={false}
            tickCount={4}
            domain={[0, limit ?? ((max: number) => Math.max(max, 3))]}
            unit={unit}
          />
          <Tooltip
            cursor={{ fill: 'var(--tint)', stroke: 'var(--mid)' }}
            isAnimationActive={false}
            filterNull={false}
            content={({ active, payload }) => {
              const p = payload?.[0]?.payload as Point | undefined
              return active && p ? (
                <div className="tooltip">
                  <strong>
                    {p.label} · {p.value === undefined ? 'No data' : +p.value.toFixed(2) + unit}
                  </strong>
                  {p.detail && <small>{p.detail}</small>}
                  {p.average !== undefined && <small>7-day avg. {p.average.toFixed(1)}</small>}
                </div>
              ) : null
            }}
          />
          {line ? (
            <Line
              {...common}
              stroke={ink}
              strokeWidth={2.5}
              dot={points.length < 100 ? { r: 3, fill: ink } : false}
              activeDot={{ r: 5 }}
            />
          ) : (
            <Bar
              {...common}
              maxBarSize={36}
              fill="var(--mid)"
              radius={[6, 6, 2, 2]}
              activeBar={{ fill: ink }}
              minPointSize={2}
            />
          )}
          {average && (
            <Line
              dataKey="average"
              stroke={ink}
              dot={false}
              strokeWidth={2.5}
              animationDuration={240}
              isAnimationActive={!reduce}
            />
          )}
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  )
}
export function ChartCard({
  title,
  subtitle,
  children,
  ...props
}: Props & { title: string; subtitle: string; children?: React.ReactNode }) {
  return (
    <Fade>
      <section className="card chart">
        <div className="spread">
          <h2>{title}</h2>
          {children}
        </div>
        <small>{subtitle}</small>
        <Plot {...props} />
      </section>
    </Fade>
  )
}
