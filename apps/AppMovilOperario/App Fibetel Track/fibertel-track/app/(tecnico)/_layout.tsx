import { Drawer } from 'expo-router/drawer';
import { ClipboardList, Map, Package, User } from 'lucide-react-native';

export default function TecnicoDrawerLayout() {
  return (
    <Drawer
      screenOptions={{
        headerShown: true,
        headerStyle: { backgroundColor: '#003366' },
        headerTintColor: '#fff',
        drawerActiveTintColor: '#003366',
        drawerInactiveTintColor: '#64748b',
      }}
    >
      <Drawer.Screen
        name="home/index"
        options={{
          title: 'Mis Órdenes',
          drawerIcon: ({ color, size }) => <ClipboardList color={color} size={size} />,
        }}
      />
      <Drawer.Screen
        name="home/map"
        options={{
          title: 'Mapa de Ruta',
          drawerIcon: ({ color, size }) => <Map color={color} size={size} />,
        }}
      />
      <Drawer.Screen
        name="home/inventory"
        options={{
          title: 'Mi Inventario',
          drawerIcon: ({ color, size }) => <Package color={color} size={size} />,
        }}
      />
      <Drawer.Screen
        name="home/profile"
        options={{
          title: 'Mi Perfil',
          drawerIcon: ({ color, size }) => <User color={color} size={size} />,
        }}
      />
      {/* Ocultamos las pantallas que no deben estar en el menú pero son parte del stack */}
      <Drawer.Screen
        name="attendance-check"
        options={{
          drawerItemStyle: { display: 'none' },
          headerShown: false,
          swipeEnabled: false,
        }}
      />
      <Drawer.Screen
        name="orden/execution"
        options={{
          drawerItemStyle: { display: 'none' },
          headerShown: false,
          swipeEnabled: false,
        }}
      />
    </Drawer>
  );
}
