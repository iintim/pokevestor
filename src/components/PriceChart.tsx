"use client";

import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { CurrencyCode } from "@/lib/types";

type Point = { date: string; price: number };

export function PriceChart({
  history,
  currency,
  rates,
}: {
  history: Point[];
  currency: CurrencyCode;
  rates: Record<string, number>;
}) {
  if (!history.length) {
    return (
      <div className="panel flex h-64 items-center justify-center text-[var(--text-muted)]">
        No free price history for this card yet.
      </div>
    );
  }

  const rate = currency === "USD" ? 1 : rates[currency] || 1;
  const data = history.map((p) => ({
    date: p.date,
    price: Number((p.price * rate).toFixed(2)),
  }));

  return (
    <div className="panel p-3 sm:p-4 h-72 sm:h-80">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
          <CartesianGrid stroke="rgba(148,163,184,0.12)" vertical={false} />
          <XAxis
            dataKey="date"
            tick={{ fill: "#93a4b8", fontSize: 11 }}
            minTickGap={40}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            tick={{ fill: "#93a4b8", fontSize: 11 }}
            width={56}
            axisLine={false}
            tickLine={false}
            tickFormatter={(v) =>
              currency === "JPY" ? `${Math.round(v)}` : `${v}`
            }
          />
          <Tooltip
            contentStyle={{
              background: "#111a26",
              border: "1px solid rgba(148,163,184,0.2)",
              borderRadius: 10,
            }}
            labelStyle={{ color: "#93a4b8" }}
            formatter={(value) => [
              `${currency} ${Number(value).toLocaleString()}`,
              "Price",
            ]}
          />
          <Line
            type="monotone"
            dataKey="price"
            stroke="#2dd4bf"
            strokeWidth={2.2}
            dot={false}
            activeDot={{ r: 4, fill: "#e8c547" }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
