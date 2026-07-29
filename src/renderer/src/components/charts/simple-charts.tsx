import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts'

const AXIS = { fontSize: 11, fill: '#8A8997' }

export function LikelihoodChart({
  data
}: {
  data: Array<{ label: string; before: number | null; after: number | null }>
}) {
  return (
    <ResponsiveContainer width="100%" height={220}>
      <LineChart data={data} margin={{ top: 8, right: 12, bottom: 4, left: -10 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#EFEEF3" />
        <XAxis dataKey="label" tick={AXIS} stroke="#E4E3E8" />
        <YAxis domain={[0, 100]} tick={AXIS} stroke="#E4E3E8" unit="%" />
        <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
        <Legend wrapperStyle={{ fontSize: 12 }} />
        <Line dataKey="before" name="Likelihood before" stroke="#5B3FD6" strokeWidth={2} connectNulls />
        <Line dataKey="after" name="Likelihood after" stroke="#556B52" strokeWidth={2} connectNulls />
      </LineChart>
    </ResponsiveContainer>
  )
}

export function SudsTrendChart({
  data
}: {
  data: Array<{ label: string; start: number | null; peak: number | null; end: number | null }>
}) {
  return (
    <ResponsiveContainer width="100%" height={220}>
      <LineChart data={data} margin={{ top: 8, right: 12, bottom: 4, left: -20 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#EFEEF3" />
        <XAxis dataKey="label" tick={AXIS} stroke="#E4E3E8" />
        <YAxis domain={[0, 10]} tick={AXIS} stroke="#E4E3E8" />
        <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
        <Legend wrapperStyle={{ fontSize: 12 }} />
        <Line dataKey="start" name="Start" stroke="#4069A8" strokeWidth={2} connectNulls />
        <Line dataKey="peak" name="Peak" stroke="#C96F4A" strokeWidth={2} connectNulls />
        <Line dataKey="end" name="End" stroke="#556B52" strokeWidth={2} connectNulls />
      </LineChart>
    </ResponsiveContainer>
  )
}

export function DurationChart({ data }: { data: Array<{ label: string; seconds: number }> }) {
  return (
    <ResponsiveContainer width="100%" height={220}>
      <BarChart
        data={data.map((d) => ({ ...d, minutes: Math.round((d.seconds / 60) * 10) / 10 }))}
        margin={{ top: 8, right: 12, bottom: 4, left: -20 }}
      >
        <CartesianGrid strokeDasharray="3 3" stroke="#EFEEF3" />
        <XAxis dataKey="label" tick={AXIS} stroke="#E4E3E8" />
        <YAxis tick={AXIS} stroke="#E4E3E8" unit="m" />
        <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} formatter={(v) => [`${v} min`, 'Time engaged']} />
        <Bar dataKey="minutes" name="Time engaged (min)" fill="#5B3FD6" radius={[4, 4, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  )
}

const DONUT_COLORS = ['#5B3FD6', '#556B52', '#7356E8', '#4069A8', '#C96F4A']

export function DonutChart({ data }: { data: Array<{ name: string; value: number }> }) {
  return (
    <ResponsiveContainer width="100%" height={220}>
      <PieChart>
        <Pie data={data} dataKey="value" nameKey="name" innerRadius={50} outerRadius={80} paddingAngle={2}>
          {data.map((_, i) => (
            <Cell key={i} fill={DONUT_COLORS[i % DONUT_COLORS.length]} />
          ))}
        </Pie>
        <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
        <Legend wrapperStyle={{ fontSize: 12 }} />
      </PieChart>
    </ResponsiveContainer>
  )
}
