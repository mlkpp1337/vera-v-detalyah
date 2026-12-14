import React, { useState } from 'react';
import { Image, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSettings } from '../context/Settings';

/** Круглая аватарка: фото пользователя или значок человечка, если фото нет или оно не загрузилось. */
export function UserAvatar({ url, size = 38, muted }: { url?: string | null; size?: number; muted?: boolean }) {
  const { theme_ } = useSettings();
  const [broken, setBroken] = useState(false);
  const box = {
    width: size,
    height: size,
    borderRadius: size / 2,
    borderWidth: 1,
    borderColor: theme_.accentBorder,
    backgroundColor: theme_.accentSoft,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    overflow: 'hidden' as const,
  };
  return (
    <View style={box}>
      {url && !broken ? (
        <Image source={{ uri: url }} style={{ width: size, height: size }} onError={() => setBroken(true)} />
      ) : (
        <Ionicons name="person" size={Math.round(size * 0.47)} color={muted ? theme_.textMuted : theme_.accent} />
      )}
    </View>
  );
}
