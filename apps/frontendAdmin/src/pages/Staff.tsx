import { useState } from 'react';
import { AdminDashboardLayout } from '@/components/layout/AdminDashboardLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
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
import { authApi, type RegisterStaffDto } from '@/lib/api';
import { UserCog, Plus, Loader2 } from 'lucide-react';

const ROLES: RegisterStaffDto['role_name'][] = ['admin', 'technician', 'supervisor', 'customer'];

export default function Staff() {
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role_name, setRole_name] = useState<RegisterStaffDto['role_name']>('technician');
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await authApi.registerStaff({ email, password, role_name });
      toast({ title: 'Usuario creado', description: `Rol: ${role_name}` });
      setOpen(false);
      setEmail('');
      setPassword('');
    } catch (err: unknown) {
      const msg = err && typeof err === 'object' && 'response' in err
        ? (err as { response?: { data?: { message?: string } } }).response?.data?.message
        : err instanceof Error ? err.message : 'Error al registrar';
      toast({ variant: 'destructive', title: 'Error', description: String(msg) });
    } finally {
      setLoading(false);
    }
  };

  return (
    <AdminDashboardLayout title="Gestión Staff" description="Registro de técnicos y supervisores">
      <Card className="card-elevated">
        <CardHeader>
          <CardTitle>Registrar usuario (Auth)</CardTitle>
          <CardDescription>Solo administradores.</CardDescription>
        </CardHeader>
        <CardContent>
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button className="gradient-primary shadow-primary">
                <Plus className="mr-2 h-4 w-4" />
                Nuevo usuario
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Nuevo usuario</DialogTitle>
                <DialogDescription>Email, contraseña y rol (admin, technician, supervisor, customer).</DialogDescription>
              </DialogHeader>
              <form onSubmit={handleSubmit}>
                <div className="grid gap-4 py-4">
                  <div className="grid gap-2">
                    <Label htmlFor="staff-email">Email</Label>
                    <Input
                      id="staff-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                      placeholder="usuario@fibertel.com"
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="staff-password">Contraseña (mín. 6)</Label>
                    <Input
                      id="staff-password"
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      minLength={6}
                      placeholder="••••••••"
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label>Rol</Label>
                    <Select value={role_name} onValueChange={(v) => setRole_name(v as RegisterStaffDto['role_name'])}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {ROLES.map((r) => (
                          <SelectItem key={r} value={r}>{r}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <DialogFooter>
                  <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancelar</Button>
                  <Button type="submit" disabled={loading}>
                    {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                    Crear
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </CardContent>
      </Card>
    </AdminDashboardLayout>
  );
}
