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
import { servicesApi, customersApi, plansApi, type ServiceDto, type CreateServiceDto, type UpdateServiceDto } from '@/lib/api';
import { Pencil, Trash2, Loader2, RefreshCw } from 'lucide-react';

export default function Servicios() {
  const [list, setList] = useState<ServiceDto[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  const fetchList = async () => {
    setLoading(true);
    try {
      const { data } = await servicesApi.list();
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
    <AdminDashboardLayout title="Servicios (Red)">
      <Card className="card-elevated">
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Listado</CardTitle>

          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="icon" onClick={fetchList} disabled={loading}>
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            </Button>
            <CreateServiceDialog onSuccess={fetchList} />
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
                  <TableHead>Dirección</TableHead>
                  <TableHead>Cliente</TableHead>
                  <TableHead>Plan</TableHead>
                  <TableHead>Monto</TableHead>
                  <TableHead>sync_status</TableHead>
                  <TableHead>unms_device_id</TableHead>
                  <TableHead className="text-right">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {list.map((s) => (
                  <TableRow key={s.id}>
                    <TableCell className="font-mono text-xs">{s.id.slice(0, 8)}…</TableCell>
                    <TableCell>{s.address_text}</TableCell>
                    <TableCell>{s.customer?.full_name ?? s.customer_id}</TableCell>
                    <TableCell>{s.plan?.name ?? s.plan_id}</TableCell>
                    <TableCell>S/ {s.monthly_amount}</TableCell>
                    <TableCell>
                      <Badge variant={s.sync_status === 'synced' ? 'default' : s.sync_status === 'error' ? 'destructive' : 'secondary'}>
                        {s.sync_status}
                      </Badge>
                    </TableCell>
                    <TableCell className="font-mono text-xs">{s.unms_device_id ?? '—'}</TableCell>
                    <TableCell className="text-right">
                      <EditServiceDialog service={s} onSuccess={fetchList} />
                      <DeleteServiceButton id={s.id} onSuccess={fetchList} />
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

function CreateServiceDialog({ onSuccess }: { onSuccess: () => void }) {
  const [open, setOpen] = useState(false);
  const [customers, setCustomers] = useState<{ id: string; full_name: string }[]>([]);
  const [plans, setPlans] = useState<{ id: string; name: string }[]>([]);
  const [customer_id, setCustomer_id] = useState('');
  const [plan_id, setPlan_id] = useState('');
  const [address_text, setAddress_text] = useState('');
  const [status, setStatus] = useState('active');
  const [billing_day, setBilling_day] = useState(5);
  const [monthly_amount, setMonthly_amount] = useState(0);
  const [unms_device_id, setUnms_device_id] = useState('');
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    if (!open) return;
    (async () => {
      try {
        const [cRes, pRes] = await Promise.all([customersApi.list(), plansApi.list()]);
        setCustomers(cRes.data);
        setPlans(pRes.data);
      } catch (_) { }
    })();
  }, [open]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customer_id || !plan_id || !address_text.trim()) {
      toast({ variant: 'destructive', title: 'Campos requeridos', description: 'customer_id, plan_id, address_text.' });
      return;
    }
    setLoading(true);
    try {
      const payload: CreateServiceDto = {
        customer_id,
        plan_id,
        address_text: address_text.trim(),
        status,
        billing_day,
        monthly_amount,
      };
      if (unms_device_id.trim()) payload.unms_device_id = unms_device_id.trim();
      await servicesApi.create(payload);
      toast({ title: 'Servicio creado' });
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
        <Button className="gradient-primary shadow-primary">Nuevo servicio</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Crear servicio</DialogTitle>
          <DialogDescription>POST /services — customer_id, plan_id, address_text, status, billing_day, monthly_amount. Opcional: unms_device_id.</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit}>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label>Cliente</Label>
              <Select value={customer_id} onValueChange={setCustomer_id} required>
                <SelectTrigger><SelectValue placeholder="Seleccionar" /></SelectTrigger>
                <SelectContent>
                  {customers.map((c) => <SelectItem key={c.id} value={c.id}>{c.full_name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label>Plan</Label>
              <Select value={plan_id} onValueChange={setPlan_id} required>
                <SelectTrigger><SelectValue placeholder="Seleccionar" /></SelectTrigger>
                <SelectContent>
                  {plans.map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label>Dirección</Label>
              <Input value={address_text} onChange={(e) => setAddress_text(e.target.value)} required />
            </div>
            <div className="grid gap-2">
              <Label>Estado</Label>
              <Select value={status} onValueChange={setStatus}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="active">active</SelectItem>
                  <SelectItem value="suspended">suspended</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label>Día facturación (1-31)</Label>
              <Input type="number" min={1} max={31} value={billing_day} onChange={(e) => setBilling_day(Number(e.target.value))} />
            </div>
            <div className="grid gap-2">
              <Label>Monto mensual</Label>
              <Input type="number" min={0} step={0.01} value={monthly_amount} onChange={(e) => setMonthly_amount(Number(e.target.value))} />
            </div>
            <div className="grid gap-2">
              <Label>unms_device_id (opcional)</Label>
              <Input value={unms_device_id} onChange={(e) => setUnms_device_id(e.target.value)} />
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

function EditServiceDialog({ service, onSuccess }: { service: ServiceDto; onSuccess: () => void }) {
  const [open, setOpen] = useState(false);
  const [address_text, setAddress_text] = useState(service.address_text);
  const [status, setStatus] = useState(service.status);
  const [billing_day, setBilling_day] = useState(service.billing_day);
  const [monthly_amount, setMonthly_amount] = useState(service.monthly_amount);
  const [unms_device_id, setUnms_device_id] = useState(service.unms_device_id ?? '');
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const payload: UpdateServiceDto = { address_text, status, billing_day, monthly_amount };
      if (unms_device_id !== undefined) payload.unms_device_id = unms_device_id || undefined;
      await servicesApi.update(service.id, payload);
      toast({ title: 'Servicio actualizado' });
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
          <DialogTitle>Editar servicio</DialogTitle>

        </DialogHeader>
        <form onSubmit={handleSubmit}>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label>Dirección</Label>
              <Input value={address_text} onChange={(e) => setAddress_text(e.target.value)} required />
            </div>
            <div className="grid gap-2">
              <Label>Estado</Label>
              <Select value={status} onValueChange={setStatus}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="active">active</SelectItem>
                  <SelectItem value="suspended">suspended</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label>Día facturación</Label>
              <Input type="number" min={1} max={31} value={billing_day} onChange={(e) => setBilling_day(Number(e.target.value))} />
            </div>
            <div className="grid gap-2">
              <Label>Monto mensual</Label>
              <Input type="number" min={0} step={0.01} value={monthly_amount} onChange={(e) => setMonthly_amount(Number(e.target.value))} />
            </div>
            <div className="grid gap-2">
              <Label>unms_device_id</Label>
              <Input value={unms_device_id} onChange={(e) => setUnms_device_id(e.target.value)} />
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

function DeleteServiceButton({ id, onSuccess }: { id: string; onSuccess: () => void }) {
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const handleDelete = async () => {
    if (!confirm('¿Eliminar este servicio?')) return;
    setLoading(true);
    try {
      await servicesApi.remove(id);
      toast({ title: 'Servicio eliminado' });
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
