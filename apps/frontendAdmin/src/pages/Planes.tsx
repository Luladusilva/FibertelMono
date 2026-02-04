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
import { useToast } from '@/hooks/use-toast';
import { plansApi, type PlanDto, type CreatePlanDto, type UpdatePlanDto } from '@/lib/api';
import { Plus, Pencil, Trash2, Loader2, RefreshCw } from 'lucide-react';

export default function Planes() {
  const [list, setList] = useState<PlanDto[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  const fetchList = async () => {
    setLoading(true);
    try {
      const { data } = await plansApi.list();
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
    <AdminDashboardLayout title="Catálogo Planes" >
      <Card className="card-elevated">
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Listado</CardTitle>

          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="icon" onClick={fetchList} disabled={loading}>
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            </Button>
            <CreatePlanDialog onSuccess={fetchList} />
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
                  <TableHead>Precio (S/)</TableHead>
                  <TableHead>Descarga (Mbps)</TableHead>
                  <TableHead>Subida (Mbps)</TableHead>
                  <TableHead className="text-right">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {list.map((p) => (
                  <TableRow key={p.id}>
                    <TableCell className="font-medium">{p.name}</TableCell>
                    <TableCell>{p.price}</TableCell>
                    <TableCell>{p.download_speed}</TableCell>
                    <TableCell>{p.upload_speed}</TableCell>
                    <TableCell className="text-right">
                      <EditPlanDialog plan={p} onSuccess={fetchList} />
                      <DeletePlanButton id={p.id} onSuccess={fetchList} />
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

function CreatePlanDialog({ onSuccess }: { onSuccess: () => void }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [price, setPrice] = useState(0);
  const [download_speed, setDownload_speed] = useState(100);
  const [upload_speed, setUpload_speed] = useState(100);
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast({ variant: 'destructive', title: 'Nombre requerido' });
      return;
    }
    setLoading(true);
    try {
      const payload: CreatePlanDto = { name: name.trim(), price, download_speed, upload_speed };
      await plansApi.create(payload);
      toast({ title: 'Plan creado' });
      setOpen(false);
      setName('');
      setPrice(0);
      setDownload_speed(100);
      setUpload_speed(100);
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
          Nuevo plan
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Crear plan</DialogTitle>

        </DialogHeader>
        <form onSubmit={handleSubmit}>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label>Nombre</Label>
              <Input value={name} onChange={(e) => setName(e.target.value)} required placeholder="Ej. Fibra 100 Mbps" />
            </div>
            <div className="grid gap-2">
              <Label>Precio (S/)</Label>
              <Input type="number" min={0} step={0.01} value={price} onChange={(e) => setPrice(Number(e.target.value))} required />
            </div>
            <div className="grid gap-2">
              <Label>Descarga (Mbps)</Label>
              <Input type="number" min={1} value={download_speed} onChange={(e) => setDownload_speed(Number(e.target.value))} required />
            </div>
            <div className="grid gap-2">
              <Label>Subida (Mbps)</Label>
              <Input type="number" min={1} value={upload_speed} onChange={(e) => setUpload_speed(Number(e.target.value))} required />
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

function EditPlanDialog({ plan, onSuccess }: { plan: PlanDto; onSuccess: () => void }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState(plan.name);
  const [price, setPrice] = useState(plan.price);
  const [download_speed, setDownload_speed] = useState(plan.download_speed);
  const [upload_speed, setUpload_speed] = useState(plan.upload_speed);
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const payload: UpdatePlanDto = { name, price, download_speed, upload_speed };
      await plansApi.update(plan.id, payload);
      toast({ title: 'Plan actualizado' });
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
          <DialogTitle>Editar plan</DialogTitle>
          <DialogDescription>PATCH /plans/:id</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit}>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label>Nombre</Label>
              <Input value={name} onChange={(e) => setName(e.target.value)} required />
            </div>
            <div className="grid gap-2">
              <Label>Precio (S/)</Label>
              <Input type="number" min={0} step={0.01} value={price} onChange={(e) => setPrice(Number(e.target.value))} required />
            </div>
            <div className="grid gap-2">
              <Label>Descarga (Mbps)</Label>
              <Input type="number" min={1} value={download_speed} onChange={(e) => setDownload_speed(Number(e.target.value))} required />
            </div>
            <div className="grid gap-2">
              <Label>Subida (Mbps)</Label>
              <Input type="number" min={1} value={upload_speed} onChange={(e) => setUpload_speed(Number(e.target.value))} required />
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

function DeletePlanButton({ id, onSuccess }: { id: string; onSuccess: () => void }) {
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const handleDelete = async () => {
    if (!confirm('¿Eliminar este plan?')) return;
    setLoading(true);
    try {
      await plansApi.remove(id);
      toast({ title: 'Plan eliminado' });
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
