import React from 'react';
import Svg, { Circle, Defs, G, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

type Props = { height?: number; opacity?: number };

/** Светящаяся фигурка человека, как в видео. Ноги стоят на нижней границе. */
export function GlowFigure({ height = 120, opacity = 1 }: Props) {
  const w = height * 0.5;
  const cx = w / 2;
  const headR = height * 0.1;
  return (
    <Svg width={w} height={height} opacity={opacity}>
      <Defs>
        <RadialGradient id="fig" cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor="#FFFFFF" stopOpacity={0.35} />
          <Stop offset="1" stopColor="#FFFFFF" stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Rect x={0} y={0} width={w} height={height} fill="url(#fig)" />
      <G fill="#FFFFFF">
        <Circle cx={cx} cy={headR + 2} r={headR} />
        <Path
          d={`M${cx - w * 0.2},${height * 0.3}
              Q${cx},${height * 0.22} ${cx + w * 0.2},${height * 0.3}
              L${cx + w * 0.22},${height * 0.6}
              L${cx + w * 0.12},${height * 0.6}
              L${cx + w * 0.12},${height}
              L${cx - w * 0.12},${height}
              L${cx - w * 0.12},${height * 0.6}
              L${cx - w * 0.22},${height * 0.6} Z`}
        />
      </G>
    </Svg>
  );
}
