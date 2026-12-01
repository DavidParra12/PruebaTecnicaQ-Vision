/** Datos de prueba generados en tiempo de ejecución (únicos por corrida). */
const stamp = () => `${Date.now()}`.slice(-8);

export function nuevoUsuario() {
  const id = stamp();
  return {
    documento: `9${id}`, // número de cédula ficticio
    nombres: 'QA Automation',
    apellidos: `Prueba ${id}`,
    email: `qa.bonbonite+${id}@example.com`,
    password: `Qa!Test${id}Aa`,
  };
}

export const comprador = {
  tipoDocumento: 'CC',
  documento: '1000000001',
  nombres: 'QA',
  apellidos: 'Automatizacion',
  genero: 'option_2', // Mujer
  email: 'qa.bonbonite.compra@example.com',
  telefono: '3001234567',
  departamento: 'ANT', // Antioquía
  ciudad: 'Medellín',
  direccion: 'Calle 10 # 43-20',
};

export const reservante = {
  nombre: 'QA Automatizacion',
  email: 'qa.bonbonite.reserva@example.com',
  telefono: '3001234567',
  documento: '1000000001',
};

export const flags = {
  crearCuenta: process.env.ALLOW_ACCOUNT_CREATION === 'true',
  realizarPedido: process.env.ALLOW_PLACE_ORDER === 'true',
  enviarReserva: process.env.ALLOW_RESERVATION_SUBMIT === 'true',
};
