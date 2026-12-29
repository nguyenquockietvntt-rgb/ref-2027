"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

const PIE_COLORS = [
  "#002B63",
  "#0077CE",
  "#00865E",
  "#C99A42",
  "#00C8F0",
  "#63C947",
  "#4B5E76",
];

export function AdminCharts({
  dailySeries,
  categoryBreakdown,
}: {
  dailySeries: { date: string; count: number }[];
  categoryBreakdown: { name: string; value: number }[];
}) {
  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <div className="rounded-2xl border border-[#D9E5F1] bg-white p-5 lg:col-span-7">
        <h3 className="text-sm font-bold text-[#002B63]">
          Số lượng đăng ký theo ngày
        </h3>
        <div className="mt-4 h-[260px] w-full">
          {dailySeries.length ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dailySeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5EEF6" />
                <XAxis dataKey="date" tick={{ fontSize: 12, fill: "#4B5E76" }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: "#4B5E76" }} />
                <Tooltip cursor={{ fill: "rgba(0, 74, 152, 0.06)" }} />
                <Bar dataKey="count" name="Đăng ký" fill="#004A98" maxBarSize={56} radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex h-full items-center justify-center text-xs text-[#647991]">
              Chưa có dữ liệu đăng ký.
            </div>
          )}
        </div>
      </div>

      <div className="rounded-2xl border border-[#D9E5F1] bg-white p-5 lg:col-span-5">
        <h3 className="text-sm font-bold text-[#002B63]">
          Phân bổ theo nhóm đối tượng
        </h3>
        <div className="mt-4 h-[260px] w-full">
          {categoryBreakdown.length ? (
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={categoryBreakdown}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  outerRadius={82}
                  label={(entry) => `${entry.value}`}
                >
                  {categoryBreakdown.map((_, idx) => (
                    <Cell
                      key={idx}
                      fill={PIE_COLORS[idx % PIE_COLORS.length]}
                    />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex h-full items-center justify-center text-xs text-[#647991]">
              Chưa có dữ liệu phân bổ.
            </div>
          )}
        </div>
        <div className="mt-2 flex flex-wrap gap-2">
          {categoryBreakdown.slice(0, 6).map((c, idx) => (
            <span
              key={c.name}
              className="inline-flex items-center gap-1.5 text-[11px] text-[#354B66]"
            >
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: PIE_COLORS[idx % PIE_COLORS.length] }}
              />
              {c.name} ({c.value})
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
