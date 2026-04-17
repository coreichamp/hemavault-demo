import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Label,
} from 'recharts'

interface Props {
  dataPoints: [number, number][] // [I, V]
}

export default function IVChart({ dataPoints }: Props) {
  const data = dataPoints.map(([i, v]) => ({ v, i }))

  return (
    <ResponsiveContainer width="100%" height={380}>
      <LineChart data={data} margin={{ top: 16, right: 32, left: 16, bottom: 32 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#eee" />
        <XAxis dataKey="v" type="number" domain={['auto', 'auto']}>
          <Label value="Voltage V (V)" position="insideBottom" offset={-16} style={{ fill: '#555', fontSize: 13 }} />
        </XAxis>
        <YAxis dataKey="i" type="number" domain={['auto', 'auto']}>
          <Label value="Current I (A)" angle={-90} position="insideLeft" offset={8} style={{ fill: '#555', fontSize: 13 }} />
        </YAxis>
        <Tooltip
          formatter={(value: number, name: string) => [
            value.toExponential(4),
            name === 'i' ? 'Current (A)' : 'Voltage (V)',
          ]}
          labelFormatter={(label: number) => `V = ${Number(label).toExponential(4)}`}
        />
        <Line
          type="monotone"
          dataKey="i"
          stroke="#c0392b"
          strokeWidth={2}
          dot={dataPoints.length <= 200 ? { r: 2 } : false}
          isAnimationActive={false}
        />
      </LineChart>
    </ResponsiveContainer>
  )
}
