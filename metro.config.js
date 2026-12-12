// Learn more https://docs.expo.io/guides/customizing-metro
const { getDefaultConfig } = require('expo/metro-config');

/** @type {import('expo/metro-config').MetroConfig} */
const config = getDefaultConfig(__dirname);

// Тексты Библии (assets/bible/*.bjson) — ресурсы, а не JS-модули: не раздувают бандл, читаются с диска.
config.resolver.assetExts.push('bjson');

module.exports = config;
