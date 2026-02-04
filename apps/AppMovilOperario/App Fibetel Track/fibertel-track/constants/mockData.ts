export type UserRole = 'admin' | 'supervisor' | 'tecnico';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  avatar?: string;
  coordinates?: {
    latitude: number;
    longitude: number;
  };
  lastActive?: string;
}

export interface Client {
  id: string;
  name: string;
  address: string;
  debt: boolean;
  coordinates: {
    latitude: number;
    longitude: number;
  };
}

export interface Order {
  id: string;
  clientId: string;
  technicianId?: string;
  type: 'installation' | 'repair';
  status: 'pending' | 'in_progress' | 'completed';
  scheduledTime: string;
  client: Client;
}

export interface InventoryItem {
  id: string;
  name: string;
  quantity: number;
  unit: string;
}

export interface InventoryLog {
  id: string;
  technicianId: string;
  technicianName: string;
  itemId: string;
  itemName: string;
  quantity: number;
  timestamp: string;
  evidenceUrl?: string;
}

export interface NAP {
  id: string;
  name: string;
  coordinates: {
    latitude: number;
    longitude: number;
  };
  ports: boolean[]; // 16 ports, true = occupied
}

export interface Request {
    id: string;
    clientName: string;
    address: string;
    type: 'installation' | 'repair';
    status: 'unassigned';
    timestamp: string;
}

export const USERS: User[] = [
  { id: 'u1', name: 'Admin User', email: 'admin@fibertel.com', role: 'admin' },
  { id: 'u2', name: 'Juan Perez', email: 'juan@fibertel.com', role: 'tecnico', coordinates: { latitude: -34.6037, longitude: -58.3816 }, lastActive: '2023-10-27T10:30:00Z' },
  { id: 'u3', name: 'Maria Supervisor', email: 'maria@fibertel.com', role: 'supervisor' },
  { id: 'u4', name: 'Pedro Tecnico', email: 'pedro@fibertel.com', role: 'tecnico', coordinates: { latitude: -34.6080, longitude: -58.3850 }, lastActive: '2023-10-27T10:45:00Z' },
];

export const CLIENTS: Client[] = [
  { id: 'c1', name: 'Carlos Gomez', address: 'Av. Libertador 1234', debt: false, coordinates: { latitude: -34.6037, longitude: -58.3816 } },
  { id: 'c2', name: 'Ana Lopez', address: 'Calle 50 456', debt: true, coordinates: { latitude: -34.6040, longitude: -58.3820 } },
];

export const ORDERS: Order[] = [
  { id: 'o1', clientId: 'c1', technicianId: 'u2', type: 'installation', status: 'pending', scheduledTime: '2023-10-27T10:00:00Z', client: CLIENTS[0] },
  { id: 'o2', clientId: 'c2', technicianId: 'u2', type: 'repair', status: 'pending', scheduledTime: '2023-10-27T14:00:00Z', client: CLIENTS[1] },
];

export const INVENTORY: InventoryItem[] = [
  { id: 'i1', name: 'Bobina Fibra Óptica', quantity: 5, unit: 'unidades' },
  { id: 'i2', name: 'Router WiFi 6', quantity: 10, unit: 'unidades' },
  { id: 'i3', name: 'Conectores SC/APC', quantity: 100, unit: 'unidades' },
];

export const INVENTORY_LOGS: InventoryLog[] = [
    { id: 'l1', technicianId: 'u2', technicianName: 'Juan Perez', itemId: 'i1', itemName: 'Bobina Fibra Óptica', quantity: 1, timestamp: '2023-10-27T09:00:00Z', evidenceUrl: 'mock-url' },
    { id: 'l2', technicianId: 'u4', technicianName: 'Pedro Tecnico', itemId: 'i3', itemName: 'Conectores SC/APC', quantity: 10, timestamp: '2023-10-27T09:30:00Z' },
];

export const REQUESTS: Request[] = [
    { id: 'r1', clientName: 'Nuevo Cliente 1', address: 'Calle Falsa 123', type: 'installation', status: 'unassigned', timestamp: '2023-10-27T08:00:00Z' },
    { id: 'r2', clientName: 'Empresa XYZ', address: 'Av. Corrientes 2000', type: 'repair', status: 'unassigned', timestamp: '2023-10-27T08:15:00Z' },
];

export const NAPS: NAP[] = [
  {
    id: 'n1',
    name: 'NAP-Poste-45',
    coordinates: { latitude: -34.6037, longitude: -58.3816 },
    ports: [true, true, false, false, true, false, false, false, false, false, false, false, false, false, false, false],
  },
];
