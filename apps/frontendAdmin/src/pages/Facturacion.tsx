import { useEffect, useState } from 'react';
import { AdminDashboardLayout } from '@/components/layout/AdminDashboardLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { invoicesApi, servicesApi, type InvoiceDto, type CreateInvoiceDto, type UpdateInvoiceDto } from '@/lib/api';
import { Plus, Pencil, Trash2, Loader2, RefreshCw, MessageCircle } from 'lucide-react';

export default function Facturacion() {
  const [list, setList] = useState<InvoiceDto[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  const fetchList = async () => {
    setLoading(true);
    try {
      const { data } = await invoicesApi.list();
      setList(data);
    } catch (e) {
      toast({ variant: 'destructive', title: 'Error', description: 'No se pudo cargar la lista.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchList();
  }, []);

  return (
    <AdminDashboardLayout title="Facturación" description="Gestión de facturas y notificaciones WhatsApp">
      <Card className="card-elevated">
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Listado</CardTitle>

          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="icon" onClick={fetchList} disabled={loading}>
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            </Button>
            <CreateInvoiceDialog onSuccess={fetchList} />
            <GenerateMonthlyButton onSuccess={fetchList} />
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>ID</TableHead>
                  <TableHead>Servicio</TableHead>
                  <TableHead>Periodo</TableHead>
                  <TableHead>Total</TableHead>
                  <TableHead>Vencimiento</TableHead>
                  <TableHead>Estado</TableHead>
                  <TableHead>Notif.</TableHead>
                  <TableHead className="text-right">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {list.map((inv) => (
                  <TableRow key={inv.id}>
                    <TableCell className="font-mono text-xs">{inv.id.slice(0, 8)}…</TableCell>
                    <TableCell>{inv.service_id?.slice(0, 8)}…</TableCell>
                    <TableCell>{inv.period}</TableCell>
                    <TableCell>S/ {inv.total}</TableCell>
                    <TableCell>{inv.due_date}</TableCell>
                    <TableCell>
                      <Badge variant={inv.status === 'paid' ? 'default' : inv.status === 'invoiced' ? 'secondary' : 'outline'}>
                        {inv.status}
                      </Badge>
                    </TableCell>
                    <TableCell>{inv.notification_count ?? 0}</TableCell>
                    <TableCell className="text-right">
                      <EditInvoiceDialog invoice={inv} onSuccess={fetchList} />
                      <SendWhatsAppButton id={inv.id} onSuccess={fetchList} />
                      <DeleteInvoiceButton id={inv.id} onSuccess={fetchList} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </AdminDashboardLayout>
  );
}

function CreateInvoiceDialog({ onSuccess }: { onSuccess: () => void }) {
  const [open, setOpen] = useState(false);
  const [services, setServices] = useState<{ id: string; address_text?: string }[]>([]);
  const [service_id, setService_id] = useState('');
  const [period, setPeriod] = useState('');
  const [total, setTotal] = useState(0);
  const [status, setStatus] = useState('pending');
  const [due_date, setDue_date] = useState('');
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    if (!open) return;
    (async () => {
      try {
        const { data } = await servicesApi.list();
        setServices(data);
      } catch (_) { }
    })();
  }, [open]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!service_id || !period || !due_date) {
      toast({ variant: 'destructive', title: 'Campos requeridos', description: 'service_id, period, due_date.' });
      return;
    }
    setLoading(true);
    try {
      const payload: CreateInvoiceDto = { service_id, period, total, status, due_date };
      await invoicesApi.create(payload);
      toast({ title: 'Factura creada' });
      setOpen(false);
      onSuccess();
    } catch (err: unknown) {
      const msg = err && typeof err === 'object' && 'response' in err
        ? (err as { response?: { data?: { message?: string } } }).response?.data?.message
        : err instanceof Error ? err.message : 'Error';
      toast({ variant: 'destructive', title: 'Error', description: String(msg) });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="gradient-primary shadow-primary">
          <Plus className="mr-2 h-4 w-4" />
          Nueva factura
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Crear factura</DialogTitle>

        </DialogHeader>
        <form onSubmit={handleSubmit}>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label>Servicio</Label>
              <Select value={service_id} onValueChange={setService_id} required>
                <SelectTrigger><SelectValue placeholder="Seleccionar" /></SelectTrigger>
                <SelectContent>
                  {services.map((s) => <SelectItem key={s.id} value={s.id}>{s.address_text ?? s.id}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label>Periodo (YYYY-MM)</Label>
              <Input value={period} onChange={(e) => setPeriod(e.target.value)} placeholder="2026-01" required />
            </div>
            <div className="grid gap-2">
              <Label>Total</Label>
              <Input type="number" min={0} step={0.01} value={total} onChange={(e) => setTotal(Number(e.target.value))} required />
            </div>
            <div className="grid gap-2">
              <Label>Estado</Label>
              <Select value={status} onValueChange={setStatus}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="pending">pending</SelectItem>
                  <SelectItem value="paid">paid</SelectItem>
                  <SelectItem value="invoiced">invoiced</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label>Vencimiento (YYYY-MM-DD)</Label>
              <Input value={due_date} onChange={(e) => setDue_date(e.target.value)} placeholder="2026-02-05" required />
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancelar</Button>
            <Button type="submit" disabled={loading}>{loading ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Crear'}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function GenerateMonthlyButton({ onSuccess }: { onSuccess: () => void }) {
  const [open, setOpen] = useState(false);
  const [period, setPeriod] = useState('');
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!period.trim()) {
      toast({ variant: 'destructive', title: 'Periodo requerido (YYYY-MM)' });
      return;
    }
    setLoading(true);
    try {
      await invoicesApi.generateMonthly(period.trim());
      toast({ title: 'Deudas generadas', description: `Periodo ${period}` });
      setOpen(false);
      setPeriod('');
      onSuccess();
    } catch (err: unknown) {
      const msg = err && typeof err === 'object' && 'response' in err
        ? (err as { response?: { data?: { message?: string } } }).response?.data?.message
        : err instanceof Error ? err.message : 'Error';
      toast({ variant: 'destructive', title: 'Error', description: String(msg) });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline">Generar mes</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Generar deudas del mes</DialogTitle>

        </DialogHeader>
        <form onSubmit={handleSubmit}>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label>Periodo (YYYY-MM)</Label>
              <Input value={period} onChange={(e) => setPeriod(e.target.value)} placeholder="2026-01" required />
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancelar</Button>
            <Button type="submit" disabled={loading}>{loading ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Generar'}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function EditInvoiceDialog({ invoice, onSuccess }: { invoice: InvoiceDto; onSuccess: () => void }) {
  const [open, setOpen] = useState(false);
  const [total, setTotal] = useState(invoice.total);
  const [status, setStatus] = useState(invoice.status);
  const [due_date, setDue_date] = useState(invoice.due_date);
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const payload: UpdateInvoiceDto = { total, status, due_date };
      await invoicesApi.update(invoice.id, payload);
      toast({ title: 'Factura actualizada' });
      setOpen(false);
      onSuccess();
    } catch (err: unknown) {
      const msg = err && typeof err === 'object' && 'response' in err
        ? (err as { response?: { data?: { message?: string } } }).response?.data?.message
        : err instanceof Error ? err.message : 'Error';
      toast({ variant: 'destructive', title: 'Error', description: String(msg) });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="icon"><Pencil className="h-4 w-4" /></Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Editar factura</DialogTitle>
          <DialogDescription>PATCH /invoices/:id</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit}>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label>Total</Label>
              <Input type="number" min={0} step={0.01} value={total} onChange={(e) => setTotal(Number(e.target.value))} required />
            </div>
            <div className="grid gap-2">
              <Label>Estado</Label>
              <Select
                value={status}
                onValueChange={(value) => setStatus(value as "pending" | "paid" | "invoiced")}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="pending">pending</SelectItem>
                  <SelectItem value="paid">paid</SelectItem>
                  <SelectItem value="invoiced">invoiced</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label>Vencimiento</Label>
              <Input value={due_date} onChange={(e) => setDue_date(e.target.value)} required />
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancelar</Button>
            <Button type="submit" disabled={loading}>{loading ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Guardar'}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function SendWhatsAppButton({ id, onSuccess }: { id: string; onSuccess: () => void }) {
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const handleSend = async () => {
    setLoading(true);
    try {
      await invoicesApi.sendWhatsApp(id);
      toast({ title: 'Recordatorio enviado', description: 'WhatsApp enviado al cliente.' });
      onSuccess();
    } catch (err: unknown) {
      const msg = err && typeof err === 'object' && 'response' in err
        ? (err as { response?: { data?: { message?: string } } }).response?.data?.message
        : err instanceof Error ? err.message : 'Error';
      toast({ variant: 'destructive', title: 'Error', description: String(msg) });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Button variant="ghost" size="icon" onClick={handleSend} disabled={loading} title="Enviar WhatsApp">
      {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <MessageCircle className="h-4 w-4 text-success" />}
    </Button>
  );
}

function DeleteInvoiceButton({ id, onSuccess }: { id: string; onSuccess: () => void }) {
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const handleDelete = async () => {
    if (!confirm('¿Eliminar esta factura?')) return;
    setLoading(true);
    try {
      await invoicesApi.remove(id);
      toast({ title: 'Factura eliminada' });
      onSuccess();
    } catch (err: unknown) {
      const msg = err && typeof err === 'object' && 'response' in err
        ? (err as { response?: { data?: { message?: string } } }).response?.data?.message
        : err instanceof Error ? err.message : 'Error';
      toast({ variant: 'destructive', title: 'Error', description: String(msg) });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Button variant="ghost" size="icon" onClick={handleDelete} disabled={loading}>
      {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4 text-destructive" />}
    </Button>
  );
}
