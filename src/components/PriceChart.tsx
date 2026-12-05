"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

type Point = { date: string; value: number };

export function PriceChart({ data, currency }: { data: Point[]; currency: string }) {
  if (!data.length) {
    return (
      <div className="chart-empty">
        <p>No free history series for this card yet.</p>
      </div>
    );
  }

  return (
    <div className="chart-wrap">
      <ResponsiveContainer width="100%" height={280}>
        <AreaChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="pvFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#2dd4bf" stopOpacity={0.45} />
              <stop offset="100%" stopColor="#2dd4bf" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="rgba(148,163,184,0.12)" vertical={false} />
          <XAxis dataKey="date" tick={{ fill: "#93a4b8", fontSize: 11 }} minTickGap={40} />
          <YAxis
            tick={{ fill: "#93a4b8", fontSize: 11 }}
            width={56}
            tickFormatter={(v) => Number(v).toFixed(0)}
          />
          <Tooltip
            contentStyle={{
              background: "#111a26",
              border: "1px solid rgba(45,212,191,0.25)",
              borderRadius: 8,
            }}
            labelStyle={{ color: "#e8eef7" }}
            formatter={(value) => [`${currency} ${Number(value ?? 0).toFixed(2)}`, "Value"]}
          />
          <Area type="monotone" dataKey="value" stroke="#2dd4bf" fill="url(#pvFill)" strokeWidth={2} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
