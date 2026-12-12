import React from 'react';
import { FlexWidget, TextWidget } from 'react-native-android-widget';
import type { WidgetPayload } from './shared';

const BG = '#0F141D';
const GOLD = '#F5A623';
const DIM = '#3A4356';

/** Android-виджет: серия дней, звёзды за 7 дней и стих дня. */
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
      }}
    >
      <FlexWidget style={{ flexDirection: 'row', width: 'match_parent', alignItems: 'center', justifyContent: 'space-between' }}>
        <FlexWidget style={{ flexDirection: 'column' }}>
          <TextWidget text={data.appName} style={{ fontSize: 11, color: '#B8C1D1' }} maxLines={1} />
          <FlexWidget style={{ flexDirection: 'row', alignItems: 'center' }}>
            <TextWidget text="★" style={{ fontSize: 24, color: GOLD }} />
            <TextWidget text={` ${data.current}`} style={{ fontSize: 24, color: '#FFFFFF', fontWeight: 'bold' }} />
            <TextWidget text={`  ${data.title}`} style={{ fontSize: 11, color: '#B8C1D1' }} maxLines={1} />
          </FlexWidget>
        </FlexWidget>
      </FlexWidget>
      <FlexWidget style={{ flexDirection: 'row', width: 'match_parent', justifyContent: 'space-between', marginTop: 6 }}>
        {data.last7.split('').map((c, i) => (
          <FlexWidget key={i} style={{ flexDirection: 'column', alignItems: 'center' }}>
            <TextWidget text="★" style={{ fontSize: 15, color: c === '1' ? GOLD : DIM }} />
            <TextWidget text={days[i] ?? ''} style={{ fontSize: 9, color: '#7D879A' }} />
          </FlexWidget>
        ))}
      </FlexWidget>
      {data.verseText ? (
        <FlexWidget style={{ flexDirection: 'column', width: 'match_parent', marginTop: 10, flex: 1 }}>
          <TextWidget text={data.verseTitle.toUpperCase()} style={{ fontSize: 9, color: GOLD, fontWeight: 'bold', letterSpacing: 0.1 }} />
          <TextWidget
            text={`«${data.verseText}»`}
            style={{ fontSize: 12, color: '#FFFFFF', marginTop: 3 }}
            maxLines={4}
            truncate="END"
          />
          <TextWidget text={data.verseRef} style={{ fontSize: 10, color: '#B8C1D1', marginTop: 3 }} maxLines={1} />
        </FlexWidget>
      ) : null}
    </FlexWidget>
  );
}
