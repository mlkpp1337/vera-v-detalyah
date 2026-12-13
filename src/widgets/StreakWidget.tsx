import React from 'react';
import { FlexWidget, TextWidget } from 'react-native-android-widget';
import type { WidgetPayload } from './shared';

const BG = '#0F141D';
const GOLD = '#F5A623';
const SOFT = '#B8C1D1';
const MUTED = '#7D879A';

/**
 * Размер шрифта стиха по его длине: Android-виджет не умеет сам ужимать текст под высоту,
 * поэтому короткий стих крупнее, длинный мельче, и стих помещается целиком в 4×2.
 */
export function verseFontSize(text: string): number {
  const n = text.length;
  if (n <= 70) return 18;
  if (n <= 110) return 16;
  if (n <= 150) return 14;
  if (n <= 200) return 13;
  return 12;
}

/** Android-виджет «Стих дня»: сверху звезда, «стих дня» и ссылка, ниже стих целиком. */
export function StreakWidget({ data }: { data: WidgetPayload }) {
  const text = data.verseText;
  return (
    <FlexWidget
      clickAction="OPEN_APP"
      style={{
        height: 'match_parent',
        width: 'match_parent',
        backgroundColor: BG,
        borderRadius: 22,
        paddingHorizontal: 14,
        paddingVertical: 12,
        flexDirection: 'column',
      }}
    >
      <FlexWidget style={{ flexDirection: 'row', width: 'match_parent', alignItems: 'center' }}>
        <TextWidget text="✦" style={{ fontSize: 18, color: GOLD }} />
        <FlexWidget style={{ flexDirection: 'column', marginLeft: 8 }}>
          <TextWidget text={data.verseTitle.toLowerCase()} style={{ fontSize: 11, color: SOFT }} maxLines={1} />
          <TextWidget text={data.verseRef} style={{ fontSize: 13, color: '#FFFFFF', fontWeight: 'bold' }} maxLines={1} />
        </FlexWidget>
      </FlexWidget>
      <FlexWidget style={{ flex: 1, width: 'match_parent', marginTop: 6 }}>
        {text ? <TextWidget text={text} style={{ fontSize: verseFontSize(text), color: '#FFFFFF' }} /> : null}
      </FlexWidget>
      <TextWidget text={`© ${data.appName}`} style={{ fontSize: 9, color: MUTED }} maxLines={1} />
    </FlexWidget>
  );
}
