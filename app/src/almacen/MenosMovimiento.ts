// "Reducir movimiento" del teléfono: si está activo, sin confeti ni tarjetas que giran.
import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

export function useMenosMovimiento() {
  const [menos, setMenos] = useState(false);
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setMenos).catch(() => {});
    const s = AccessibilityInfo.addEventListener('reduceMotionChanged', setMenos);
    return () => s.remove();
  }, []);
  return menos;
}
