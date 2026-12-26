// Metro (empaquetador de Expo). Solo se agrega "tflite" para que el modelo de "¿Qué ave es? Por foto" viaje dentro de la app.
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);
config.resolver.assetExts.push('tflite');

module.exports = config;
