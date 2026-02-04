import { AdminDashboardLayout } from '@/components/layout/AdminDashboardLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuth } from '@/contexts/AuthContext';
import { Shield, Activity, Users, Wifi } from 'lucide-react';

export default function Dashboard() {
  const { user } = useAuth();

  return (
    <AdminDashboardLayout title="Dashboard" description="Resumen del panel de administración">
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        <Card className="card-elevated">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Sesión</CardTitle>
            <Shield className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <p className="text-sm sm:text-base md:text-lg font-bold break-all leading-tight text-slate-800">
              {user?.email ?? '—'}
            </p>
            <p className="text-[10px] uppercase tracking-wider text-muted-foreground mt-1 font-semibold">
              Rol: Admin
            </p>
          </CardContent>
        </Card>
        <Card className="card-elevated">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Módulos</CardTitle>
            <Activity className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">6</p>
            <p className="text-xs text-muted-foreground">Staff, Clientes, Servicios, Planes, Facturación</p>
          </CardContent>
        </Card>
        <Card className="card-elevated">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Gestión</CardTitle>
            <Users className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">CRUD</p>
            <p className="text-xs text-muted-foreground">Clientes, Planes, Servicios, Facturas</p>
          </CardContent>
        </Card>
        <Card className="card-elevated">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Red</CardTitle>
            <Wifi className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">UISP</p>
            <p className="text-xs text-muted-foreground">sync_status, unms_device_id</p>
          </CardContent>
        </Card>
      </div>
      <Card className="mt-6 card-elevated">
        <CardHeader>
          <CardTitle>Bienvenido al Panel de Administración</CardTitle>
          <CardDescription>
            Usa el menú lateral para gestionar Staff, Clientes, Servicios de red, Planes y Facturación.
            Todas las operaciones requieren autenticación con rol admin.
          </CardDescription>
        </CardHeader>
      </Card>
    </AdminDashboardLayout>
  );
}
