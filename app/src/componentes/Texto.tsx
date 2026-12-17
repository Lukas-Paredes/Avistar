// Texto de la app: pone la letra de la identidad (Dosis de cartel para títulos y negritas, Figtree para el texto) según el grosor
// y aplica el tamaño de letra elegido en Configuración. Se usa en vez de Text de react-native.
import type React from 'react';
import { Text as RNText, StyleSheet, type TextProps, type TextStyle } from 'react-native';
import { fuente } from '../tema';
import { escalaLetra } from '../almacen/Ajustes';
import { t, tHijos } from '../i18n';

const familia = (s: TextStyle) => {
  if (s.fontFamily) return s.fontFamily;
  const w = String(s.fontWeight ?? '400');
  if (w === '800' || w === '900') return fuente.titulo;
  if (w === '700' || w === 'bold') return fuente.negrita;
  if (w === '600') return fuente.semi;
  if (w === '500') return fuente.media;
  if (s.fontStyle === 'italic') return fuente.cursiva;
  return fuente.normal;
};

export function Text({ style, children, accessibilityLabel, ...props }: TextProps) {
  const s = (StyleSheet.flatten(style) ?? {}) as TextStyle;
  const e = escalaLetra();
  return (
    <RNText
      {...props}
      accessibilityLabel={t(accessibilityLabel)}
      style={[style, {
        fontFamily: familia(s), fontWeight: 'normal', fontStyle: 'normal',
        fontSize: (s.fontSize ?? 15) * e,
        ...(s.lineHeight ? { lineHeight: s.lineHeight * e } : {}),
      }]}
    >
      {tHijos(children) as React.ReactNode}
    </RNText>
  );
}
