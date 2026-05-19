import React from "react";
import { View, Text } from "react-native";
import Svg, { Rect, G, Line, Path, Circle, Text as SvgText } from "react-native-svg";
import { useTheme } from "@/src/theme/ThemeContext";

export interface BarDatum {
  label: string;
  value: number;
}

interface BarChartProps {
  data: BarDatum[];
  height?: number;
  color?: string;
  formatValue?: (v: number) => string;
}

export function BarChart({ data, height = 180, color, formatValue }: BarChartProps) {
  const { colors } = useTheme();
  const max = Math.max(1, ...data.map((d) => d.value));
  const barColor = color ?? colors.primary;
  const padding = 24;
  const innerH = height - padding * 1.5;
  const [w, setW] = React.useState(320);
  const barW = data.length ? Math.max(8, (w - padding * 2) / data.length - 8) : 16;

  return (
    <View
      style={{ width: "100%", height }}
      onLayout={(e) => setW(e.nativeEvent.layout.width)}
    >
      <Svg width={w} height={height}>
        <Line x1={padding} y1={innerH + 4} x2={w - padding} y2={innerH + 4} stroke={colors.border} strokeWidth={1} />
        {data.map((d, i) => {
          const h = (d.value / max) * innerH;
          const x = padding + i * ((w - padding * 2) / Math.max(1, data.length)) + 4;
          const y = innerH + 4 - h;
          return (
            <G key={d.label + i}>
              <Rect x={x} y={y} width={barW} height={Math.max(2, h)} rx={6} fill={barColor} opacity={0.9} />
              <SvgText
                x={x + barW / 2}
                y={innerH + 22}
                fontSize="10"
                fill={colors.textSecondary}
                textAnchor="middle"
              >
                {d.label}
              </SvgText>
              {d.value > 0 ? (
                <SvgText
                  x={x + barW / 2}
                  y={y - 4}
                  fontSize="10"
                  fontWeight="700"
                  fill={colors.textPrimary}
                  textAnchor="middle"
                >
                  {formatValue ? formatValue(d.value) : d.value}
                </SvgText>
              ) : null}
            </G>
          );
        })}
      </Svg>
    </View>
  );
}

export interface PieDatum {
  label: string;
  value: number;
  color: string;
}

interface PieChartProps {
  data: PieDatum[];
  size?: number;
  thickness?: number;
}

export function PieChart({ data, size = 160, thickness = 28 }: PieChartProps) {
  const { colors } = useTheme();
  const total = data.reduce((s, d) => s + d.value, 0);
  const r = size / 2 - thickness / 2;
  const cx = size / 2;
  const cy = size / 2;

  if (total === 0) {
    return (
      <View style={{ width: size, height: size, alignItems: "center", justifyContent: "center" }}>
        <Svg width={size} height={size}>
          <Circle cx={cx} cy={cy} r={r} stroke={colors.border} strokeWidth={thickness} fill="none" />
        </Svg>
        <Text style={{ position: "absolute", color: colors.textSecondary, fontSize: 12 }}>No data</Text>
      </View>
    );
  }

  let startAngle = -Math.PI / 2;
  const circ = 2 * Math.PI * r;

  return (
    <View style={{ flexDirection: "row", alignItems: "center" }}>
      <Svg width={size} height={size}>
        <Circle cx={cx} cy={cy} r={r} stroke={colors.border} strokeWidth={thickness} fill="none" opacity={0.4} />
        {data.map((d, i) => {
          const fraction = d.value / total;
          const dashLen = fraction * circ;
          const rotation = (startAngle * 180) / Math.PI + 90;
          startAngle += fraction * 2 * Math.PI;
          return (
            <Circle
              key={d.label + i}
              cx={cx}
              cy={cy}
              r={r}
              stroke={d.color}
              strokeWidth={thickness}
              fill="none"
              strokeDasharray={`${dashLen} ${circ}`}
              transform={`rotate(${rotation - 90}, ${cx}, ${cy})`}
              strokeLinecap="butt"
            />
          );
        })}
      </Svg>
      <View style={{ marginLeft: 16, flex: 1 }}>
        {data.map((d) => {
          const pct = total ? Math.round((d.value / total) * 100) : 0;
          return (
            <View key={d.label} style={{ flexDirection: "row", alignItems: "center", marginBottom: 6 }}>
              <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: d.color, marginRight: 8 }} />
              <Text style={{ fontSize: 12, color: colors.textSecondary, flex: 1 }}>{d.label}</Text>
              <Text style={{ fontSize: 12, fontWeight: "700", color: colors.textPrimary }}>{pct}%</Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

export interface LineDatum {
  label: string;
  value: number;
}

interface LineChartProps {
  data: LineDatum[];
  height?: number;
  color?: string;
}

export function LineChart({ data, height = 180, color }: LineChartProps) {
  const { colors } = useTheme();
  const [w, setW] = React.useState(320);
  const lineColor = color ?? colors.primary;
  const padding = 24;
  const innerH = height - padding * 1.5;
  const max = Math.max(1, ...data.map((d) => d.value));

  const points = data.map((d, i) => {
    const x = padding + (i * (w - padding * 2)) / Math.max(1, data.length - 1);
    const y = innerH + 4 - (d.value / max) * innerH;
    return { x, y, d };
  });

  const pathD = points.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x} ${p.y}`).join(" ");
  const areaD = `${pathD} L ${points.length ? points[points.length - 1].x : 0} ${innerH + 4} L ${padding} ${innerH + 4} Z`;

  return (
    <View style={{ width: "100%", height }} onLayout={(e) => setW(e.nativeEvent.layout.width)}>
      <Svg width={w} height={height}>
        <Line x1={padding} y1={innerH + 4} x2={w - padding} y2={innerH + 4} stroke={colors.border} strokeWidth={1} />
        <Path d={areaD} fill={lineColor} opacity={0.12} />
        <Path d={pathD} stroke={lineColor} strokeWidth={2.5} fill="none" strokeLinejoin="round" strokeLinecap="round" />
        {points.map((p, i) => (
          <G key={i}>
            <Circle cx={p.x} cy={p.y} r={3.5} fill={lineColor} />
            <SvgText
              x={p.x}
              y={innerH + 22}
              fontSize="10"
              fill={colors.textSecondary}
              textAnchor="middle"
            >
              {p.d.label}
            </SvgText>
          </G>
        ))}
      </Svg>
    </View>
  );
}
