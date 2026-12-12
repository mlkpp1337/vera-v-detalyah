import React from 'react';
import { FlexWidget, TextWidget } from 'react-native-android-widget';
import type { WidgetPayload } from './shared';

const BG = '#0F141D';
const GOLD = '#F5A623';
const DIM = '#3A4356';

/** Android-виджет: число дней подряд и звёзды за последние 7 дней. */
export function StreakWidget({ data }: { data: WidgetPayload }) {
  const days = data.days.split(',');
  return (
    <FlexWidget
      clickAction="OPEN_APP"
      style={{
        height: 'match_parent',
        width: 'match_parent',
        backgroundColor: BG,
        borderRadius: 22,
        padding: 14,
        flexDirection: 'column',
        justifyContent: 'space-between',
      }}
    >
      <TextWidget text={data.appName} style={{ fontSize: 12, color: '#B8C1D1' }} />
      <FlexWidget style={{ flexDirection: 'row', alignItems: 'center' }}>
        <TextWidget text="★" style={{ fontSize: 30, color: GOLD }} />
        <TextWidget text={` ${data.current}`} style={{ fontSize: 30, color: '#FFFFFF', fontWeight: 'bold' }} />
      </FlexWidget>
      <TextWidget text={data.title} style={{ fontSize: 12, color: '#B8C1D1' }} />
      <FlexWidget style={{ flexDirection: 'row', width: 'match_parent', justifyContent: 'space-between' }}>
        {data.last7.split('').map((c, i) => (
          <FlexWidget key={i} style={{ flexDirection: 'column', alignItems: 'center' }}>
            <TextWidget text="★" style={{ fontSize: 16, color: c === '1' ? GOLD : DIM }} />
            <TextWidget text={days[i] ?? ''} style={{ fontSize: 9, color: '#7D879A' }} />
          </FlexWidget>
        ))}
      </FlexWidget>
    </FlexWidget>
  );
}
