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
import { useToast } from '@/hooks/use-toast';
import { customersApi, type CustomerProfile, type CreateCustomerDto, type UpdateCustomerDto } from '@/lib/api';
import { Plus, Pencil, Trash2, Loader2, RefreshCw } from 'lucide-react';

const DOC_TYPES = ['DNI', 'RUC'] as const;
const BILLING_TYPES = ['BOLETA', 'FACTURA', 'PROFORMA'] as const;

export default function Clientes() {
  const [list, setList] = useState<CustomerProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [openCreate, setOpenCreate] = useState(false);
  const [editing, setEditing] = useState<CustomerProfile | null>(null);
  const { toast } = useToast();

  const fetchList = async () => {
    setLoading(true);
    try {
      const { data } = await customersApi.list();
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
    <AdminDashboardLayout title="Clientes">
      <Card className="card-elevated">
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Listado</CardTitle>

          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="icon" onClick={fetchList} disabled={loading}>
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            </Button>
            <CreateCustomerDialog open={openCreate} onOpenChange={setOpenCreate} onSuccess={fetchList} />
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
                  <TableHead>Nombre</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Teléfono</TableHead>
                  <TableHead>Doc</TableHead>
                  <TableHead>UISP ID</TableHead>
                  <TableHead className="text-right">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {list.map((c) => (
                  <TableRow key={c.id}>
                    <TableCell className="font-medium">{c.full_name}</TableCell>
                    <TableCell>{c.email}</TableCell>
                    <TableCell>{c.phone ?? '—'}</TableCell>
                    <TableCell>{c.document_type ?? '—'} {c.document_number ?? ''}</TableCell>
                    <TableCell>{c.uisp_client_id ?? '—'}</TableCell>
                    <TableCell className="text-right">
                      <EditCustomerDialog customer={c} onSuccess={fetchList} />
                      <DeleteCustomerButton id={c.id} onSuccess={fetchList} />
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

function CreateCustomerDialog({
  open,
  onOpenChange,
  onSuccess,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onSuccess: () => void;
}) {
  const [user_id, setUser_id] = useState('');
  const [full_name, setFull_name] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [document_type, setDocument_type] = useState<string>('');
  const [document_number, setDocument_number] = useState('');
  const [billing_document_type, setBilling_document_type] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user_id.trim() || !full_name.trim() || !email.trim()) {
      toast({ variant: 'destructive', title: 'Campos requeridos', description: 'user_id, full_name, email.' });
      return;
    }
    setLoading(true);
    try {
      const payload: CreateCustomerDto = {
        user_id: user_id.trim(),
        full_name: full_name.trim(),
        email: email.trim(),
      };
      if (phone.trim()) payload.phone = phone.trim();
      if (document_type) payload.document_type = document_type as CreateCustomerDto['document_type'];
      if (document_number.trim()) payload.document_number = document_number.trim();
      if (billing_document_type) payload.billing_document_type = billing_document_type as CreateCustomerDto['billing_document_type'];
      await customersApi.create(payload);
      toast({ title: 'Cliente creado' });
      onOpenChange(false);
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
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <Button className="gradient-primary shadow-primary">
          <Plus className="mr-2 h-4 w-4" />
          Nuevo cliente
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Crear cliente</DialogTitle>

        </DialogHeader>
        <form onSubmit={handleSubmit}>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label>user_id (UUID)</Label>
              <Input value={user_id} onChange={(e) => setUser_id(e.target.value)} placeholder="UUID del auth_users" required />
            </div>
            <div className="grid gap-2">
              <Label>Nombre completo</Label>
              <Input value={full_name} onChange={(e) => setFull_name(e.target.value)} required />
            </div>
            <div className="grid gap-2">
              <Label>Email</Label>
              <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </div>
            <div className="grid gap-2">
              <Label>Teléfono</Label>
              <Input value={phone} onChange={(e) => setPhone(e.target.value)} />
            </div>
            <div className="grid gap-2">
              <Label>Tipo doc</Label>
              <Select value={document_type} onValueChange={setDocument_type}>
                <SelectTrigger><SelectValue placeholder="Opcional" /></SelectTrigger>
                <SelectContent>
                  {DOC_TYPES.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label>Número doc</Label>
              <Input value={document_number} onChange={(e) => setDocument_number(e.target.value)} />
            </div>
            <div className="grid gap-2">
              <Label>Comprobante</Label>
              <Select value={billing_document_type} onValueChange={setBilling_document_type}>
                <SelectTrigger><SelectValue placeholder="Opcional" /></SelectTrigger>
                <SelectContent>
                  {BILLING_TYPES.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
            <Button type="submit" disabled={loading}>{loading ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Crear'}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function EditCustomerDialog({ customer, onSuccess }: { customer: CustomerProfile; onSuccess: () => void }) {
  const [open, setOpen] = useState(false);
  const [full_name, setFull_name] = useState(customer.full_name);
  const [email, setEmail] = useState(customer.email);
  const [phone, setPhone] = useState(customer.phone ?? '');
  const [document_type, setDocument_type] = useState(customer.document_type ?? '');
  const [document_number, setDocument_number] = useState(customer.document_number ?? '');
  const [billing_document_type, setBilling_document_type] = useState(customer.billing_document_type ?? '');
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const payload: UpdateCustomerDto = { full_name, email };
      if (phone !== undefined) payload.phone = phone || undefined;
      if (document_type) payload.document_type = document_type as UpdateCustomerDto['document_type'];
      if (document_number !== undefined) payload.document_number = document_number || undefined;
      if (billing_document_type) payload.billing_document_type = billing_document_type as UpdateCustomerDto['billing_document_type'];
      await customersApi.update(customer.id, payload);
      toast({ title: 'Cliente actualizado' });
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
          <DialogTitle>Editar cliente</DialogTitle>
          <DialogDescription>PATCH /customers/:id — Campos opcionales (null permitido).</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit}>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label>Nombre</Label>
              <Input value={full_name} onChange={(e) => setFull_name(e.target.value)} required />
            </div>
            <div className="grid gap-2">
              <Label>Email</Label>
              <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </div>
            <div className="grid gap-2">
              <Label>Teléfono</Label>
              <Input value={phone} onChange={(e) => setPhone(e.target.value)} />
            </div>
            <div className="grid gap-2">
              <Label>Tipo doc</Label>
              <Select value={document_type} onValueChange={setDocument_type}>
                <SelectTrigger><SelectValue placeholder="Opcional" /></SelectTrigger>
                <SelectContent>
                  {DOC_TYPES.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label>Número doc</Label>
              <Input value={document_number} onChange={(e) => setDocument_number(e.target.value)} />
            </div>
            <div className="grid gap-2">
              <Label>Comprobante</Label>
              <Select value={billing_document_type} onValueChange={setBilling_document_type}>
                <SelectTrigger><SelectValue placeholder="Opcional" /></SelectTrigger>
                <SelectContent>
                  {BILLING_TYPES.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                </SelectContent>
              </Select>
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

function DeleteCustomerButton({ id, onSuccess }: { id: string; onSuccess: () => void }) {
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const handleDelete = async () => {
    if (!confirm('¿Eliminar este cliente?')) return;
    setLoading(true);
    try {
      await customersApi.remove(id);
      toast({ title: 'Cliente eliminado' });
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
