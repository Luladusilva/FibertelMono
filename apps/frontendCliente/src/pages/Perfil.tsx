import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { SkeletonCard } from '@/components/ui/skeleton-card';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { customerApi, CustomerProfile } from '@/lib/api';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { 
  User, 
  Mail, 
  Phone, 
  FileText,
  Save,
  Loader2,
  Shield
} from 'lucide-react';

export default function Perfil() {
  const { toast } = useToast();
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const { data: profile, isLoading } = useQuery<CustomerProfile>({
    queryKey: ['profile'],
    queryFn: () => customerApi.getMe(),
  });

  const [formData, setFormData] = useState<Partial<CustomerProfile>>({});
  const [isEditing, setIsEditing] = useState(false);

  const updateMutation = useMutation({
    mutationFn: (data: Partial<CustomerProfile>) => 
      customerApi.update(profile!.id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['profile'] });
      toast({
        title: 'Perfil actualizado',
        description: 'Tus datos han sido guardados correctamente',
      });
      setIsEditing(false);
    },
    onError: (error) => {
      toast({
        variant: 'destructive',
        title: 'Error al actualizar',
        description: error instanceof Error ? error.message : 'Intenta nuevamente',
      });
    },
  });

  const handleEdit = () => {
    setFormData({
      phone: profile?.phone || '',
      document_type: profile?.document_type || '',
      document_number: profile?.document_number || '',
      billing_document_type: profile?.billing_document_type || '',
    });
    setIsEditing(true);
  };

  const handleSave = () => {
    updateMutation.mutate(formData);
  };

  const handleCancel = () => {
    setIsEditing(false);
    setFormData({});
  };

  return (
    <DashboardLayout 
      title="Mi Perfil" 
      description="Gestiona tu información personal"
    >
      <div className="max-w-2xl space-y-6">
        {isLoading ? (
          <SkeletonCard />
        ) : (
          <>
            {/* Profile Header */}
            <Card className="overflow-hidden">
              <div className="gradient-primary p-6">
                <div className="flex items-center gap-4">
                  <div className="flex h-16 w-16 items-center justify-center rounded-full bg-white/20 backdrop-blur-sm">
                    <User className="h-8 w-8 text-primary-foreground" />
                  </div>
                  <div className="text-primary-foreground">
                    <h2 className="font-display text-xl font-bold">
                      {profile?.full_name}
                    </h2>
                    <p className="text-primary-foreground/80 flex items-center gap-2">
                      <Mail className="h-4 w-4" />
                      {profile?.email}
                    </p>
                  </div>
                </div>
              </div>
            </Card>

            {/* Editable Info */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="font-display">Información Personal</CardTitle>
                  <CardDescription>Actualiza tus datos de contacto y facturación</CardDescription>
                </div>
                {!isEditing && (
                  <Button variant="outline" onClick={handleEdit}>
                    Editar
                  </Button>
                )}
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Phone */}
                <div className="space-y-2">
                  <Label htmlFor="phone" className="flex items-center gap-2">
                    <Phone className="h-4 w-4 text-muted-foreground" />
                    Teléfono
                  </Label>
                  {isEditing ? (
                    <Input
                      id="phone"
                      value={formData.phone || ''}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      placeholder="999 888 777"
                    />
                  ) : (
                    <p className="text-foreground font-medium py-2">
                      {profile?.phone || 'No especificado'}
                    </p>
                  )}
                </div>

                <Separator />

                {/* Document Type */}
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="document_type" className="flex items-center gap-2">
                      <FileText className="h-4 w-4 text-muted-foreground" />
                      Tipo de Documento
                    </Label>
                    {isEditing ? (
                      <Select
                        value={formData.document_type || ''}
                        onValueChange={(value) => setFormData({ ...formData, document_type: value })}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Seleccionar" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="DNI">DNI</SelectItem>
                          <SelectItem value="RUC">RUC</SelectItem>
                        </SelectContent>
                      </Select>
                    ) : (
                      <p className="text-foreground font-medium py-2">
                        {profile?.document_type || 'No especificado'}
                      </p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="document_number">Número de Documento</Label>
                    {isEditing ? (
                      <Input
                        id="document_number"
                        value={formData.document_number || ''}
                        onChange={(e) => setFormData({ ...formData, document_number: e.target.value })}
                        placeholder="12345678"
                      />
                    ) : (
                      <p className="text-foreground font-medium py-2">
                        {profile?.document_number || 'No especificado'}
                      </p>
                    )}
                  </div>
                </div>

                <Separator />

                {/* Billing Document Type */}
                <div className="space-y-2">
                  <Label htmlFor="billing_document_type" className="flex items-center gap-2">
                    <Shield className="h-4 w-4 text-muted-foreground" />
                    Tipo de Comprobante de Pago
                  </Label>
                  {isEditing ? (
                    <Select
                      value={formData.billing_document_type || ''}
                      onValueChange={(value) => setFormData({ ...formData, billing_document_type: value })}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Seleccionar" />
                      </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="BOLETA">Boleta</SelectItem>
                          <SelectItem value="FACTURA">Factura</SelectItem>
                          <SelectItem value="PROFORMA">Proforma</SelectItem>
                        </SelectContent>
                    </Select>
                  ) : (
                    <p className="text-foreground font-medium py-2">
                      {profile?.billing_document_type || 'No especificado'}
                    </p>
                  )}
                </div>

                {isEditing && (
                  <div className="flex gap-3 pt-4">
                    <Button
                      onClick={handleSave}
                      disabled={updateMutation.isPending}
                      className="gradient-primary shadow-primary"
                    >
                      {updateMutation.isPending ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Guardando...
                        </>
                      ) : (
                        <>
                          <Save className="mr-2 h-4 w-4" />
                          Guardar Cambios
                        </>
                      )}
                    </Button>
                    <Button variant="outline" onClick={handleCancel}>
                      Cancelar
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Account Info (Read Only) */}
            <Card className="bg-muted/50">
              <CardHeader>
                <CardTitle className="font-display text-base">Información de Cuenta</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Email</span>
                  <span className="font-medium">{profile?.email}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">ID de Cliente</span>
                  <span className="font-mono text-xs">{profile?.id}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Rol</span>
                  <span className="font-medium capitalize">{user?.role || 'customer'}</span>
                </div>
              </CardContent>
            </Card>
          </>
        )}
      </div>
    </DashboardLayout>
  );
}
