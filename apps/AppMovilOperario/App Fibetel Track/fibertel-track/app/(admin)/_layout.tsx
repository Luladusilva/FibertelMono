import { Drawer } from 'expo-router/drawer';
import { LayoutDashboard, Map, Truck, ClipboardList, Users, User } from 'lucide-react-native';

export default function AdminLayout() {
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
        name="dashboard/index" 
        options={{ 
          title: 'Dashboard',
          drawerIcon: ({ color, size }) => <LayoutDashboard color={color} size={size} />,
        }} 
      />
      <Drawer.Screen 
        name="map" 
        options={{ 
          title: 'Live Map',
          drawerIcon: ({ color, size }) => <Map color={color} size={size} />,
        }} 
      />
      <Drawer.Screen 
        name="dispatch" 
        options={{ 
          title: 'Despacho',
          drawerIcon: ({ color, size }) => <Truck color={color} size={size} />,
        }} 
      />
      <Drawer.Screen 
        name="audit" 
        options={{ 
          title: 'Auditoría',
          drawerIcon: ({ color, size }) => <ClipboardList color={color} size={size} />,
        }} 
      />
      <Drawer.Screen 
        name="users" 
        options={{ 
          title: 'Usuarios',
          drawerIcon: ({ color, size }) => <Users color={color} size={size} />,
        }} 
      />
      <Drawer.Screen 
        name="profile" 
        options={{ 
          title: 'Mi Perfil',
          drawerIcon: ({ color, size }) => <User color={color} size={size} />,
        }} 
      />
    </Drawer>
  );
}
