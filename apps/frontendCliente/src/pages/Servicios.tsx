import { useQuery } from '@tanstack/react-query';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { SkeletonCard } from '@/components/ui/skeleton-card';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { servicesApi, Service } from '@/lib/api';
import { 
  Wifi, 
  MapPin, 
  Calendar, 
  DollarSign, 
  RefreshCw,
  CheckCircle2,
  Clock,
  AlertCircle,
  ArrowUpDown,
  Zap
} from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { es } from 'date-fns/locale';

export default function Servicios() {
  const { data: services, isLoading } = useQuery<Service[]>({
    queryKey: ['services'],
    queryFn: () => servicesApi.getMyServices(),
  });

  const getSyncStatusBadge = (status: string) => {
    switch (status) {
      case 'synced':
        return <Badge className="bg-success text-success-foreground"><CheckCircle2 className="mr-1 h-3 w-3" />Sincronizado</Badge>;
      case 'pending':
        return <Badge variant="secondary"><Clock className="mr-1 h-3 w-3" />Pendiente</Badge>;
      case 'error':
        return <Badge variant="destructive"><AlertCircle className="mr-1 h-3 w-3" />Error</Badge>;
      default:
        return <Badge variant="outline">Desconocido</Badge>;
    }
  };

  return (
    <DashboardLayout 
      title="Mis Servicios" 
      description="Gestiona tus conexiones de internet"
    >
      <div className="space-y-6">
        {isLoading ? (
          <div className="grid gap-6 md:grid-cols-2">
            <SkeletonCard />
            <SkeletonCard />
          </div>
        ) : services?.length === 0 ? (
          <Card className="py-16">
            <CardContent className="text-center">
              <Wifi className="h-16 w-16 mx-auto mb-4 text-muted-foreground opacity-50" />
              <h3 className="font-display text-lg font-semibold mb-2">
                No tienes servicios activos
              </h3>
              <p className="text-muted-foreground max-w-md mx-auto">
                Contacta a nuestro equipo comercial para contratar tu servicio de fibra óptica.
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-6">
            {services?.map((service) => (
              <Card key={service.id} className="overflow-hidden">
                <div className="gradient-primary p-4">
                  <div className="flex items-center justify-between text-primary-foreground">
                    <div className="flex items-center gap-3">
                      <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/20 backdrop-blur-sm">
                        <Zap className="h-6 w-6" />
                      </div>
                      <div>
                        <h3 className="font-display text-xl font-bold">
                          {service.plan.name}
                        </h3>
                        <p className="text-sm opacity-80">
                          {service.plan.speed_down} Mbps ↓ / {service.plan.speed_up} Mbps ↑
                        </p>
                      </div>
                    </div>
                    {getSyncStatusBadge(service.sync_status)}
                  </div>
                </div>

                <CardContent className="p-6">
                  <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
                    {/* Address */}
                    <div className="flex items-start gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10">
                        <MapPin className="h-5 w-5 text-primary" />
                      </div>
                      <div>
                        <p className="text-sm font-medium text-muted-foreground">Dirección</p>
                        <p className="font-medium">{service.address_text}</p>
                      </div>
                    </div>

                    {/* Billing Day */}
                    <div className="flex items-start gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10">
                        <Calendar className="h-5 w-5 text-primary" />
                      </div>
                      <div>
                        <p className="text-sm font-medium text-muted-foreground">Día de Facturación</p>
                        <p className="font-medium">Día {service.billing_day} de cada mes</p>
                      </div>
                    </div>

                    {/* Monthly Amount */}
                    <div className="flex items-start gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10">
                        <DollarSign className="h-5 w-5 text-primary" />
                      </div>
                      <div>
                        <p className="text-sm font-medium text-muted-foreground">Monto Mensual</p>
                        <p className="font-medium">S/ {service.monthly_amount.toFixed(2)}</p>
                      </div>
                    </div>

                    {/* Last Sync */}
                    <div className="flex items-start gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10">
                        <RefreshCw className="h-5 w-5 text-primary" />
                      </div>
                      <div>
                        <p className="text-sm font-medium text-muted-foreground">Última Sincronización</p>
                        <p className="font-medium">
                          {service.last_uisp_sync 
                            ? format(parseISO(service.last_uisp_sync), "dd MMM yyyy, HH:mm", { locale: es })
                            : 'No disponible'}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Speed Display */}
                  <div className="mt-6 p-4 rounded-lg bg-muted/50">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <ArrowUpDown className="h-5 w-5 text-primary" />
                        <span className="font-medium">Velocidades Contratadas</span>
                      </div>
                      <div className="flex gap-6">
                        <div className="text-center">
                          <p className="text-2xl font-bold text-primary font-display">
                            {service.plan.speed_down}
                          </p>
                          <p className="text-xs text-muted-foreground">Mbps Descarga</p>
                        </div>
                        <div className="text-center">
                          <p className="text-2xl font-bold text-primary font-display">
                            {service.plan.speed_up}
                          </p>
                          <p className="text-xs text-muted-foreground">Mbps Subida</p>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Device ID if available */}
                  {service.unms_device_id && (
                    <div className="mt-4 text-sm text-muted-foreground">
                      <span className="font-medium">ID de Dispositivo:</span> {service.unms_device_id}
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
