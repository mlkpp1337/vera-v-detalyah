import React from 'react';
import { FlexWidget, TextWidget } from 'react-native-android-widget';
import type { WidgetPayload } from './shared';

const BG = '#0F141D';
const GOLD = '#F5A623';
const DIM = '#3A4356';
const SOFT = '#B8C1D1';
const MUTED = '#7D879A';

/** Android-виджет: серия дней, звёзды за 7 дней и стих дня. Плотная вёрстка без растягивания — под размер 4×2. */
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
        paddingHorizontal: 14,
        paddingVertical: 10,
        flexDirection: 'column',
      }}
    >
      {data.signedIn === 0 ? (
        <FlexWidget style={{ flexDirection: 'row', width: 'match_parent', alignItems: 'center' }}>
          <TextWidget text="★" style={{ fontSize: 16, color: DIM }} />
          <TextWidget text={`  ${data.signInHint}`} style={{ fontSize: 11, color: SOFT }} maxLines={2} />
          <FlexWidget style={{ flex: 1 }} />
          <TextWidget text={data.appName} style={{ fontSize: 10, color: MUTED }} maxLines={1} />
        </FlexWidget>
      ) : (
        <FlexWidget style={{ flexDirection: 'column', width: 'match_parent' }}>
          <FlexWidget style={{ flexDirection: 'row', width: 'match_parent', alignItems: 'center' }}>
            <TextWidget text="★" style={{ fontSize: 20, color: GOLD }} />
            <TextWidget text={` ${data.current}`} style={{ fontSize: 20, color: '#FFFFFF', fontWeight: 'bold' }} />
            <TextWidget text={`  ${data.title}`} style={{ fontSize: 11, color: SOFT }} maxLines={1} />
            <FlexWidget style={{ flex: 1 }} />
            <TextWidget text={data.appName} style={{ fontSize: 10, color: MUTED }} maxLines={1} />
          </FlexWidget>
          <FlexWidget style={{ flexDirection: 'row', width: 'match_parent', justifyContent: 'space-between', marginTop: 4 }}>
            {data.last7.split('').map((c, i) => (
              <FlexWidget key={i} style={{ flexDirection: 'column', alignItems: 'center' }}>
                <TextWidget text="★" style={{ fontSize: 13, color: c === '1' ? GOLD : DIM }} />
                <TextWidget text={days[i] ?? ''} style={{ fontSize: 8, color: MUTED }} />
              </FlexWidget>
            ))}
          </FlexWidget>
        </FlexWidget>
      )}
      {data.verseText ? (
        <FlexWidget style={{ flexDirection: 'column', width: 'match_parent', marginTop: 6 }}>
          <TextWidget text={data.verseTitle.toUpperCase()} style={{ fontSize: 8, color: GOLD, fontWeight: 'bold' }} />
          <TextWidget
            text={`«${data.verseText}»`}
            style={{ fontSize: 11, color: '#FFFFFF', marginTop: 2 }}
            maxLines={3}
            truncate="END"
          />
          <TextWidget text={data.verseRef} style={{ fontSize: 9, color: SOFT, marginTop: 1 }} maxLines={1} />
        </FlexWidget>
      ) : null}
    </FlexWidget>
  );
}
