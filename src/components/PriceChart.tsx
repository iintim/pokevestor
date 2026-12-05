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
              <stop offset="0%" stopColor="#3ecfbf" stopOpacity={0.45} />
              <stop offset="100%" stopColor="#3ecfbf" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
          <XAxis dataKey="date" tick={{ fill: "#9aa7a3", fontSize: 11 }} minTickGap={40} />
          <YAxis
            tick={{ fill: "#9aa7a3", fontSize: 11 }}
            width={56}
            tickFormatter={(v) => `${currency} ${Number(v).toFixed(0)}`}
          />
          <Tooltip
            contentStyle={{
              background: "#12201d",
              border: "1px solid rgba(62,207,191,0.25)",
              borderRadius: 8,
            }}
            labelStyle={{ color: "#d7ebe6" }}
            formatter={(value) => [`${currency} ${Number(value ?? 0).toFixed(2)}`, "Value"]}
          />
          <Area type="monotone" dataKey="value" stroke="#3ecfbf" fill="url(#pvFill)" strokeWidth={2} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
