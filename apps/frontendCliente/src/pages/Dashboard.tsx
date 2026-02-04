import { useQuery } from '@tanstack/react-query';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { SuspensionBanner } from '@/components/alerts/SuspensionBanner';
import { SkeletonStats, SkeletonCard } from '@/components/ui/skeleton-card';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { invoicesApi, servicesApi, DebtSummary, DebtItem, Service } from '@/lib/api';
import { 
  CreditCard, 
  Wifi, 
  Calendar, 
  TrendingUp,
  RefreshCw,
  Clock,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  Zap
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { format, parseISO, isPast } from 'date-fns';
import { es } from 'date-fns/locale';

export default function Dashboard() {
  const { data: debts, isLoading: debtsLoading } = useQuery<DebtSummary>({
    queryKey: ['debts'],
    queryFn: () => invoicesApi.getMyDebts(),
  });

  const { data: services, isLoading: servicesLoading } = useQuery<Service[]>({
    queryKey: ['services'],
    queryFn: () => servicesApi.getMyServices(),
  });

  const hasOverdueInvoice = debts?.items.some(
    (invoice) => invoice.status === 'pending' && isPast(parseISO(invoice.due_date))
  ) ?? false;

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
    <DashboardLayout title="Dashboard" description="Resumen de tu cuenta y servicios">
      <div className="space-y-6">
        {/* Suspension Banner */}
        {debts && (
          <SuspensionBanner 
            hasOverdueInvoice={hasOverdueInvoice} 
            totalDebt={debts.totalPending} 
          />
        )}

        {/* Stats Grid */}
        {debtsLoading || servicesLoading ? (
          <SkeletonStats />
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {/* Total Debt Card */}
            <Card className="relative overflow-hidden">
              <div className="absolute top-0 right-0 w-20 h-20 gradient-primary opacity-10 rounded-full -translate-y-1/2 translate-x-1/2" />
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  Deuda Total
                </CardTitle>
                <CreditCard className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold font-display">
                  S/ {(debts?.totalPending ?? 0).toFixed(2)}
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  {debts?.items.length || 0} facturas pendientes
                </p>
              </CardContent>
            </Card>

            {/* Active Services Card */}
            <Card className="relative overflow-hidden">
              <div className="absolute top-0 right-0 w-20 h-20 bg-success opacity-10 rounded-full -translate-y-1/2 translate-x-1/2" />
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  Servicios Activos
                </CardTitle>
                <Wifi className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold font-display">
                  {services?.length || 0}
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  Conexiones de fibra óptica
                </p>
              </CardContent>
            </Card>

            {/* Next Payment Card */}
            <Card className="relative overflow-hidden">
              <div className="absolute top-0 right-0 w-20 h-20 bg-warning opacity-10 rounded-full -translate-y-1/2 translate-x-1/2" />
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  Próximo Pago
                </CardTitle>
                <Calendar className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold font-display">
                  {services?.[0]?.billing_day 
                    ? `Día ${services[0].billing_day}` 
                    : 'N/A'}
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  de cada mes
                </p>
              </CardContent>
            </Card>

            {/* Speed Card */}
            <Card className="relative overflow-hidden">
              <div className="absolute top-0 right-0 w-20 h-20 bg-primary opacity-10 rounded-full -translate-y-1/2 translate-x-1/2" />
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  Velocidad Contratada
                </CardTitle>
                <TrendingUp className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold font-display">
                  {services?.[0]?.plan?.speed_down || 0} Mbps
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  Descarga / {services?.[0]?.plan?.speed_up || 0} Mbps Subida
                </p>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Services & Quick Actions */}
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Services Status */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle className="font-display">Mis Servicios</CardTitle>
                <CardDescription>Estado de tus conexiones</CardDescription>
              </div>
              <Button variant="outline" size="sm" asChild>
                <Link to="/servicios">
                  Ver todos
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
            </CardHeader>
            <CardContent>
              {servicesLoading ? (
                <div className="space-y-4">
                  <SkeletonCard />
                </div>
              ) : services?.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <Wifi className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>No tienes servicios activos</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {services?.slice(0, 2).map((service) => (
                    <div
                      key={service.id}
                      className="flex items-center justify-between p-4 rounded-lg bg-muted/50 hover:bg-muted transition-colors"
                    >
                      <div className="flex items-center gap-4">
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg gradient-primary">
                          <Zap className="h-5 w-5 text-primary-foreground" />
                        </div>
                        <div>
                          <p className="font-medium">{service.plan.name}</p>
                          <p className="text-sm text-muted-foreground truncate max-w-[200px]">
                            {service.address_text}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        {getSyncStatusBadge(service.sync_status)}
                        {service.last_uisp_sync && (
                          <p className="text-xs text-muted-foreground mt-1 flex items-center justify-end gap-1">
                            <RefreshCw className="h-3 w-3" />
                            {format(parseISO(service.last_uisp_sync), 'HH:mm', { locale: es })}
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Pending Invoices */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle className="font-display">Facturas Pendientes</CardTitle>
                <CardDescription>Pagos por realizar</CardDescription>
              </div>
              <Button variant="outline" size="sm" asChild>
                <Link to="/pagos">
                  Ver todas
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
            </CardHeader>
            <CardContent>
              {debtsLoading ? (
                <div className="space-y-4">
                  <SkeletonCard />
                </div>
              ) : debts?.items.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <CheckCircle2 className="h-12 w-12 mx-auto mb-4 text-success opacity-50" />
                  <p>¡No tienes facturas pendientes!</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {debts?.items.slice(0, 3).map((invoice: DebtItem) => (
                    <div
                      key={invoice.id}
                      className="flex items-center justify-between p-4 rounded-lg border hover:border-primary/50 transition-colors"
                    >
                      <div>
                        <p className="font-medium">Factura #{invoice.invoice_number ?? invoice.period ?? invoice.id.slice(0, 8)}</p>
                        <p className="text-sm text-muted-foreground">
                          Vence: {format(parseISO(invoice.due_date), 'dd MMM yyyy', { locale: es })}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold text-lg">
                          S/ {(invoice.total ?? 0).toFixed(2)}
                        </p>
                        {isPast(parseISO(invoice.due_date)) && (
                          <Badge variant="destructive" className="text-xs">Vencida</Badge>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
}
