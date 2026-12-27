// En la web no hay reconocedor por foto (TensorFlow Lite solo corre en el teléfono).
export function prepararMotor() {}
export async function mirarFoto(_uri: string): Promise<number[]> {
  throw new Error('Solo en el teléfono');
}
export const MOTOR_DISPONIBLE = false;
