"use client";
import { useEffect, useRef } from "react";
import * as am5 from "@amcharts/amcharts5";
import * as xy from "@amcharts/amcharts5/xy";
export function ReportChart({ data, compact = false }: { data: { label: string; value: number }[]; compact?: boolean }) {
  const element = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!element.current) return;
    const root = am5.Root.new(element.current);
    const mobileViewport = window.matchMedia("(max-width: 640px)");
    let updatePriceLabels: (() => void) | undefined;
    const chart = root.container.children.push(xy.XYChart.new(root, { paddingLeft: 0, paddingRight: 30, paddingTop: 8, paddingBottom: 0, panX: false, panY: false }));
    const host = element.current;
    // Branding lives in the root tooltip layer, outside the XY chart's padding.
    // Reserve a separate footer by reducing the chart itself, not its plot padding.
    const reserveBrandingFooter = () => {
      if (!compact) chart.set("height", Math.max(1, host.clientHeight - 40));
    };
    reserveBrandingFooter();
    const sizeObserver = new ResizeObserver(reserveBrandingFooter);
    sizeObserver.observe(host);
    if (compact) {
      const xr = xy.AxisRendererX.new(root, {}); xr.labels.template.set("forceHidden", true); xr.grid.template.set("forceHidden", true);
      const yr = xy.AxisRendererY.new(root, {}); yr.labels.template.set("forceHidden", true); yr.grid.template.set("forceHidden", true);
      const x = chart.xAxes.push(xy.CategoryAxis.new(root, { categoryField: "label", renderer: xr }));
      const y = chart.yAxes.push(xy.ValueAxis.new(root, { renderer: yr }));
      const series = chart.series.push(xy.SmoothedXLineSeries.new(root, { xAxis: x, yAxis: y, categoryXField: "label", valueYField: "value", tension: 0.5, stroke: am5.color(0x72b799), fill: am5.color(0xb7d3a5) }));
      series.strokes.template.set("strokeWidth", 2.5); series.fills.template.setAll({ visible: true, fillGradient: am5.LinearGradient.new(root, { rotation: 90, stops: [{ opacity: .4 }, { opacity: 0 }] }) });
      x.data.setAll(data); series.data.setAll(data);
    } else {
      const yr = xy.AxisRendererY.new(root, { inversed: true, minGridDistance: 24 }); yr.grid.template.set("forceHidden", true); yr.labels.template.setAll({ fontSize: 12, fill: am5.color(0x000000), fontFamily: '"Noto Sans Thai", "Noto Sans Thai Fallback", sans-serif' });
      const xr = xy.AxisRendererX.new(root, {}); xr.labels.template.set("forceHidden", true); xr.grid.template.set("forceHidden", true);
      const y = chart.yAxes.push(xy.CategoryAxis.new(root, { categoryField: "label", renderer: yr }));
      const x = chart.xAxes.push(xy.ValueAxis.new(root, { min: Math.min(0, ...data.map(point => point.value)), extraMax: .25, renderer: xr }));
      const series = chart.series.push(xy.ColumnSeries.new(root, { xAxis: x, yAxis: y, categoryYField: "label", valueXField: "value", fill: am5.color(0x299a77), stroke: am5.color(0x299a77), tooltip: am5.Tooltip.new(root, { labelText: "{categoryY}: ฿{valueX.formatNumber('#,###.00')}" }) }));
      series.columns.template.setAll({ height: 11, strokeOpacity: 0, fillGradient: am5.LinearGradient.new(root, { rotation: 0, stops: [{ color: am5.color(0x16523e) }, { color: am5.color(0x309d77) }] }), cornerRadiusTR: 4, cornerRadiusBR: 4, cornerRadiusTL: 4, cornerRadiusBL: 4 });
      const priceLabels: am5.Label[] = [];
      updatePriceLabels = () => {
        const mobile = mobileViewport.matches;
        x.set("extraMax", mobile ? .5 : .25);
        priceLabels.forEach(label => label.setAll({ fontSize: mobile ? 14 : 11, fontWeight: mobile ? "600" : "400" }));
      };
      series.bullets.push(() => {
        const label = am5.Label.new(root, { text: "฿{valueX.formatNumber('#,###.00')}", populateText: true, centerY: am5.p50, fontSize: mobileViewport.matches ? 14 : 11, fontWeight: mobileViewport.matches ? "600" : "400", fontFamily: '"Noto Sans Thai", "Noto Sans Thai Fallback", sans-serif', fill: am5.color(0x000000), paddingLeft: 8 });
        priceLabels.push(label);
        return am5.Bullet.new(root, { locationX: 1, sprite: label });
      });
      updatePriceLabels();
      mobileViewport.addEventListener("change", updatePriceLabels);
      y.data.setAll(data); series.data.setAll(data);
    }
    return () => { if (updatePriceLabels) mobileViewport.removeEventListener("change", updatePriceLabels); sizeObserver.disconnect(); root.dispose(); };
  }, [data, compact]);
  return <div ref={element} className={compact ? "report-sparkline" : "report-amchart"} style={compact ? undefined : { height: Math.max(112, data.length * 32 + 52) }} role="img" aria-label={compact ? "แนวโน้มยอดขายสุทธิ" : "กราฟยอดขายสุทธิรายวัน"} />;
}
