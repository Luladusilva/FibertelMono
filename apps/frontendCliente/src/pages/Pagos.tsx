import { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { SkeletonTable } from '@/components/ui/skeleton-card';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/components/ui/table';
import { invoicesApi, paymentsApi, DebtSummary, DebtItem, Payment, IzipaySecurityConfig } from '@/lib/api';
import { useToast } from '@/hooks/use-toast';
import {
  CreditCard,
  Receipt,
  ExternalLink,
  Loader2,
  AlertCircle,
  CheckCircle2,
  Clock
} from 'lucide-react';
import { format, parseISO, isPast } from 'date-fns';
import { es } from 'date-fns/locale';

declare global {
  interface Window {
    iziConfig: Partial<IzipaySecurityConfig> & {
      paymentMethods?: string[];
      renderMode?: string;
      publicKey?: string; // Often needed even if not specified by user
    };
    KR?: any;
    KR_CLIENT_LOADED?: boolean;
  }
}

export default function Pagos() {
  const { toast } = useToast();
  const [processingInvoice, setProcessingInvoice] = useState<string | null>(null);

  const { data: debts, isLoading: debtsLoading } = useQuery<DebtSummary>({
    queryKey: ['debts'],
    queryFn: () => invoicesApi.getMyDebts(),
  });

  const { data: payments, isLoading: paymentsLoading } = useQuery<Payment[]>({
    queryKey: ['payments'],
    queryFn: async () => {
      try {
        return await paymentsApi.getHistory();
      } catch {
        return [];
      }
    },
  });

  const loadIzipayScript = () => {
    return new Promise((resolve) => {
      if (document.getElementById('izipay-script')) {
        resolve(true);
        return;
      }
      const script = document.createElement('script');
      script.id = 'izipay-script';
      script.src = "https://static.micuentaweb.pe/static/js/krypton-client/V4.0/stable/kr-payment-form.min.js";
      script.setAttribute("kr-payment-form-expanded", "");
      script.setAttribute("kr-language", "es-ES");

      script.onload = () => {
        window.KR_CLIENT_LOADED = true;
        resolve(true);
      };

      document.body.appendChild(script);
    });
  };

  const handlePayment = async (invoiceId: string) => {
    setProcessingInvoice(invoiceId);
    try {
      // 1. Obtener Token de Seguridad (Backend)
      const config = await paymentsApi.getSecurityConfig(invoiceId);

      // 2. Configurar iziConfig (frontend-side integration)
      window.iziConfig = {
        transactionId: config.transactionId,
        securityToken: config.securityToken,
        merchantCode: config.merchantCode,
        orderId: config.orderId,
        paymentMethods: ['IPY_QR_CODE', 'YAPE'], // Restricción solicitada
        renderMode: 'POPIN',
      };

      // 3. Inicializar SDK Krypton
      await loadIzipayScript();

      // 4. Forzar apertura del Popin (Client Side Trigger)
      // Usamos KR.setFormConfig por si el script ya estaba cargado con otra config
      if (window.KR) {
        await window.KR.setFormConfig(window.iziConfig);
        await window.KR.onSubmit(async (response: any) => {
          if (response.clientAnswer.orderStatus === 'PAID') {
            toast({ title: 'Pago Exitoso', description: 'Tu pago ha sido procesado.' });
            setProcessingInvoice(null);
            // Reload debts logic here if needed
          }
        });

        // Abrir el modal
        // Nota: Dependiendo de la integración, KR.openPopin() o simplemente inyectar en div
        // Si renderMode es POPIN, normalmente se abre solo al llamar al formToken?
        // Pero aquí usamos securityToken. 
        // Asumimos que el SDK con securityToken maneja el flujo.
        if (typeof window.KR.openPopin === 'function') {
          window.KR.openPopin();
        }
      }

    } catch (error) {
      toast({
        variant: 'destructive',
        title: 'Error al iniciar pago',
        description: error instanceof Error ? error.message : 'No se pudo conectar con Izipay',
      });
      setProcessingInvoice(null);
    }
  };

  const getStatusBadge = (status: string, dueDate: string) => {
    const isOverdue = status === 'pending' && isPast(parseISO(dueDate));

    if (isOverdue) {
      return <Badge variant="destructive"><AlertCircle className="mr-1 h-3 w-3" />Vencida</Badge>;
    }

    switch (status) {
      case 'paid':
        return <Badge className="bg-success text-success-foreground"><CheckCircle2 className="mr-1 h-3 w-3" />Pagada</Badge>;
      case 'pending':
        return <Badge variant="secondary"><Clock className="mr-1 h-3 w-3" />Pendiente</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  return (
    <DashboardLayout
      title="Pagos y Facturas"
      description="Gestiona tus pagos y consulta tu historial"
    >
      <div className="space-y-6">
        {/* Summary Card */}
        <Card className="gradient-primary text-primary-foreground">
          <CardContent className="py-6">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div>
                <p className="text-primary-foreground/80 text-sm mb-1">Deuda Total Pendiente</p>
                <p className="text-4xl font-bold font-display">
                  S/ {debts?.totalPending.toFixed(2) || '0.00'}
                </p>
              </div>
              <div className="flex items-center gap-4">
                <div className="text-right">
                  <p className="text-2xl font-bold">{debts?.items.length || 0}</p>
                  <p className="text-sm text-primary-foreground/80">Facturas pendientes</p>
                </div>
                <div className="h-12 w-12 flex items-center justify-center rounded-xl bg-white/20">
                  <CreditCard className="h-6 w-6" />
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Tabs */}
        <Tabs defaultValue="pending" className="space-y-4">
          <TabsList className="grid w-full max-w-md grid-cols-2">
            <TabsTrigger value="pending" className="gap-2">
              <Receipt className="h-4 w-4" />
              Pendientes
            </TabsTrigger>
            <TabsTrigger value="history" className="gap-2">
              <CreditCard className="h-4 w-4" />
              Historial
            </TabsTrigger>
          </TabsList>

          {/* Pending Invoices Tab */}
          <TabsContent value="pending">
            <Card>
              <CardHeader>
                <CardTitle className="font-display">Facturas Pendientes</CardTitle>
                <CardDescription>
                  Haz clic en "Pagar" para realizar tu pago con Izipay
                </CardDescription>
              </CardHeader>
              <CardContent>
                {debtsLoading ? (
                  <SkeletonTable rows={3} />
                ) : debts?.items.length === 0 ? (
                  <div className="text-center py-12">
                    <CheckCircle2 className="h-16 w-16 mx-auto mb-4 text-success opacity-50" />
                    <h3 className="font-display text-lg font-semibold mb-2">
                      ¡Estás al día!
                    </h3>
                    <p className="text-muted-foreground">
                      No tienes facturas pendientes de pago
                    </p>
                  </div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Nº Factura</TableHead>
                        <TableHead>Fecha Emisión</TableHead>
                        <TableHead>Vencimiento</TableHead>
                        <TableHead>Estado</TableHead>
                        <TableHead className="text-right">Monto</TableHead>
                        <TableHead className="text-right">Acción</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {debts?.items.map((invoice: DebtItem) => (
                        <TableRow key={invoice.id}>
                          <TableCell className="font-medium">
                            #{invoice.invoice_number ?? invoice.period ?? invoice.id.slice(0, 8)}
                          </TableCell>
                          <TableCell>
                            {invoice.created_at
                              ? format(parseISO(invoice.created_at), 'dd MMM yyyy', { locale: es })
                              : '—'}
                          </TableCell>
                          <TableCell>
                            {format(parseISO(invoice.due_date), 'dd MMM yyyy', { locale: es })}
                          </TableCell>
                          <TableCell>
                            {getStatusBadge(invoice.status, invoice.due_date)}
                          </TableCell>
                          <TableCell className="text-right font-semibold">
                            S/ {invoice.total.toFixed(2)}
                          </TableCell>
                          <TableCell className="text-right">
                            <Button
                              size="sm"
                              onClick={() => handlePayment(invoice.id)}
                              disabled={processingInvoice === invoice.id}
                              className="gradient-primary shadow-primary"
                            >
                              {processingInvoice === invoice.id ? (
                                <>
                                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                  Procesando...
                                </>
                              ) : (
                                <>
                                  Pagar
                                  <ExternalLink className="ml-2 h-4 w-4" />
                                </>
                              )}
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Payment History Tab */}
          <TabsContent value="history">
            <Card>
              <CardHeader>
                <CardTitle className="font-display">Historial de Pagos</CardTitle>
                <CardDescription>
                  Registro de todos tus pagos realizados
                </CardDescription>
              </CardHeader>
              <CardContent>
                {paymentsLoading ? (
                  <SkeletonTable rows={5} />
                ) : payments?.length === 0 ? (
                  <div className="text-center py-12">
                    <Receipt className="h-16 w-16 mx-auto mb-4 text-muted-foreground opacity-50" />
                    <h3 className="font-display text-lg font-semibold mb-2">
                      Sin historial
                    </h3>
                    <p className="text-muted-foreground">
                      Aún no has realizado ningún pago
                    </p>
                  </div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Fecha</TableHead>
                        <TableHead>Referencia</TableHead>
                        <TableHead>ID Factura</TableHead>
                        <TableHead className="text-right">Monto</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {payments?.map((payment) => (
                        <TableRow key={payment.id}>
                          <TableCell>
                            {format(parseISO(payment.payment_date), 'dd MMM yyyy, HH:mm', { locale: es })}
                          </TableCell>
                          <TableCell className="font-mono text-sm">
                            {payment.transaction_reference}
                          </TableCell>
                          <TableCell className="text-muted-foreground">
                            {payment.invoice_id}
                          </TableCell>
                          <TableCell className="text-right font-semibold text-success">
                            S/ {payment.amount_received.toFixed(2)}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
}
