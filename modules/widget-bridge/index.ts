import { requireOptionalNativeModule } from 'expo';

export type WidgetLink = { groups: string[]; shared: string[] };

type NativeWidgetBridge = { publish(json: string, fallbackGroup: string): WidgetLink };

/** Есть только в iOS-сборке; в Expo Go и на Android — null. */
export const WidgetBridge = requireOptionalNativeModule<NativeWidgetBridge>('WidgetBridge');
