"use client";
import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import * as am5 from "@amcharts/amcharts5";
import * as xy from "@amcharts/amcharts5/xy";

export function DashboardSalesChart({ bills }: { bills: { date: string; value: number }[] }) {
  const [period, setPeriod] = useState(1);
  const element = useRef<HTMLDivElement>(null);
  const data = useMemo(() => {
    const now = new Date();
    const day = new Date(new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Bangkok", year: "numeric", month: "2-digit", day: "2-digit" }).format(now) + "T00:00:00+07:00").getTime();
    const start = day - (period - 1) * 86400000;
    const step = period === 1 ? 3600000 : 86400000;
    const points = Array.from({ length: period === 1 ? 24 : period }, (_, i) => ({ date: start + i * step, value: 0 }));
    for (const bill of bills) { const index = Math.floor((Date.parse(bill.date) - start) / step); if (index >= 0 && index < points.length) points[index].value += bill.value; }
    return points;
  }, [bills, period]);
  useEffect(() => {
    if (!element.current) return;
    const root = am5.Root.new(element.current);
    root.setThemes([]);
    root.interfaceColors.set("grid", am5.color(0xdfe5e0));
    root.timezone = am5.Timezone.new("Asia/Bangkok");
    const chart = root.container.children.push(xy.XYChart.new(root, { panX: false, panY: false, paddingLeft: 0, paddingRight: 8 }));
    const xr = xy.AxisRendererX.new(root, { minGridDistance: 55 });
    xr.labels.template.setAll({ fill: am5.color(0x85918b), fontSize: 11, fontFamily: '"Noto Sans Thai", "Noto Sans Thai Fallback", sans-serif' });
    xr.grid.template.set("visible", false);
    const yr = xy.AxisRendererY.new(root, {});
    yr.labels.template.setAll({ fill: am5.color(0x9aa69e), fontSize: 10, fontFamily: '"Noto Sans Thai", "Noto Sans Thai Fallback", sans-serif' });
    yr.grid.template.set("strokeOpacity", .5);
    const x = chart.xAxes.push(xy.DateAxis.new(root, { baseInterval: { timeUnit: period === 1 ? "hour" : "day", count: 1 }, renderer: xr }));
    const y = chart.yAxes.push(xy.ValueAxis.new(root, { min: 0, extraMax: .1, renderer: yr }));
    const series = chart.series.push(xy.SmoothedXLineSeries.new(root, { xAxis: x, yAxis: y, valueXField: "date", valueYField: "value", stroke: am5.color(0x72b799), fill: am5.color(0xafd0ac), tooltip: am5.Tooltip.new(root, { labelText: "฿{valueY.formatNumber('#,###.00')}" }) }));
    series.strokes.template.set("strokeWidth", 2.5);
    series.fills.template.setAll({ visible: true, fillGradient: am5.LinearGradient.new(root, { rotation: 90, stops: [{ opacity: .35 }, { opacity: 0 }] }) });
    series.data.setAll(data);
    chart.set("cursor", xy.XYCursor.new(root, { xAxis: x }));
    return () => root.dispose();
  }, [data, period]);
  const total = data.reduce((sum, point) => sum + point.value, 0);
  return <section className="dashboard-sales-card"><header><div><h2>ยอดขายสุทธิ{period === 1 ? "วันนี้" : period === 7 ? " 7 วันล่าสุด" : " 30 วันล่าสุด"}</h2><strong>{total.toLocaleString("th-TH", { style: "currency", currency: "THB" })}</strong></div><div className="dashboard-periods" style={{ "--period-index": period === 30 ? 0 : period === 7 ? 1 : 2 } as CSSProperties}><span className="dashboard-period-slider" aria-hidden="true" />{[[30,"รายเดือน"],[7,"รายสัปดาห์"],[1,"วันนี้"]].map(([value,label]) => <button key={value} type="button" aria-pressed={period === value} onClick={() => setPeriod(Number(value))}>{label}</button>)}</div></header><div ref={element} className="dashboard-amchart" role="img" aria-label={`กราฟยอดขายสุทธิ ${total.toLocaleString("th-TH")} บาท`} />{!total && !bills.length ? <p className="dashboard-chart-empty">ยังไม่มียอดขายที่ชำระแล้ว</p> : null}</section>;
}
