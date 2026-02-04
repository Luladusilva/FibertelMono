import { useQuery } from '@tanstack/react-query';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { SkeletonCard } from '@/components/ui/skeleton-card';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { servicesApi, Service } from '@/lib/api';
import { useToast } from '@/hooks/use-toast';
import { 
  FileText, 
  Upload, 
  Download, 
  CheckCircle2,
  Wifi,
  User,
  Calendar,
  MapPin
} from 'lucide-react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { useState } from 'react';

export default function Contratos() {
  const { toast } = useToast();
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const { data: services, isLoading } = useQuery<Service[]>({
    queryKey: ['services'],
    queryFn: () => servicesApi.getMyServices(),
  });

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 10 * 1024 * 1024) {
        toast({
          variant: 'destructive',
          title: 'Archivo muy grande',
          description: 'El archivo no debe superar los 10MB',
        });
        return;
      }
      setSelectedFile(file);
      toast({
        title: 'Archivo seleccionado',
        description: file.name,
      });
    }
  };

  const handleUpload = () => {
    if (!selectedFile) {
      toast({
        variant: 'destructive',
        title: 'Sin archivo',
        description: 'Selecciona un archivo primero',
      });
      return;
    }

    // TODO: Implement actual upload
    toast({
      title: 'Archivo subido',
      description: 'Tu contrato ha sido enviado para revisión',
    });
    setSelectedFile(null);
  };

  const service = services?.[0];

  return (
    <DashboardLayout 
      title="Contratos y Actas" 
      description="Documentación de tu instalación"
    >
      <div className="space-y-6">
        {isLoading ? (
          <div className="grid gap-6 lg:grid-cols-2">
            <SkeletonCard />
            <SkeletonCard />
          </div>
        ) : !service ? (
          <Card className="py-16">
            <CardContent className="text-center">
              <FileText className="h-16 w-16 mx-auto mb-4 text-muted-foreground opacity-50" />
              <h3 className="font-display text-lg font-semibold mb-2">
                No hay documentos disponibles
              </h3>
              <p className="text-muted-foreground max-w-md mx-auto">
                Los documentos estarán disponibles una vez que tengas un servicio activo
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-6 lg:grid-cols-2">
            {/* Acta de Conformidad */}
            <Card>
              <CardHeader>
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg gradient-primary">
                    <FileText className="h-5 w-5 text-primary-foreground" />
                  </div>
                  <div>
                    <CardTitle className="font-display">Acta de Conformidad</CardTitle>
                    <CardDescription>Vista previa del documento</CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="p-6 bg-muted/50 rounded-lg border-2 border-dashed">
                  <div className="text-center mb-6">
                    <h3 className="font-display text-lg font-bold mb-1">
                      ACTA DE CONFORMIDAD DE INSTALACIÓN
                    </h3>
                    <p className="text-sm text-muted-foreground">
                      Fibertel - Servicio de Internet por Fibra Óptica
                    </p>
                  </div>

                  <Separator className="my-4" />

                  <div className="space-y-4">
                    <div className="flex items-center gap-3">
                      <User className="h-5 w-5 text-primary" />
                      <div>
                        <p className="text-sm text-muted-foreground">Cliente</p>
                        <p className="font-medium">{service.customer?.full_name || 'N/A'}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <Wifi className="h-5 w-5 text-primary" />
                      <div>
                        <p className="text-sm text-muted-foreground">ID de Dispositivo</p>
                        <p className="font-medium font-mono">{service.unms_device_id || 'N/A'}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <MapPin className="h-5 w-5 text-primary" />
                      <div>
                        <p className="text-sm text-muted-foreground">Dirección de Instalación</p>
                        <p className="font-medium">{service.address_text}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <Calendar className="h-5 w-5 text-primary" />
                      <div>
                        <p className="text-sm text-muted-foreground">Fecha de Documento</p>
                        <p className="font-medium">
                          {format(new Date(), "dd 'de' MMMM 'de' yyyy", { locale: es })}
                        </p>
                      </div>
                    </div>
                  </div>

                  <Separator className="my-4" />

                  <div className="text-sm text-muted-foreground text-center">
                    <p>El cliente declara conformidad con la instalación realizada</p>
                    <p className="mt-4">
                      Plan: <span className="font-medium text-foreground">{service.plan.name}</span>
                    </p>
                  </div>
                </div>

                <Button className="w-full" variant="outline">
                  <Download className="mr-2 h-4 w-4" />
                  Descargar Acta de Conformidad
                </Button>
              </CardContent>
            </Card>

            {/* Upload Contract */}
            <Card>
              <CardHeader>
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-success/10">
                    <Upload className="h-5 w-5 text-success" />
                  </div>
                  <div>
                    <CardTitle className="font-display">Subir Contrato Firmado</CardTitle>
                    <CardDescription>Sube tu contrato escaneado o en foto</CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-4">
                  <Label htmlFor="contract-file">Archivo del Contrato</Label>
                  <div className="border-2 border-dashed rounded-lg p-8 text-center hover:border-primary/50 transition-colors">
                    <Upload className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                    <p className="text-sm text-muted-foreground mb-4">
                      Arrastra tu archivo aquí o haz clic para seleccionar
                    </p>
                    <Input
                      id="contract-file"
                      type="file"
                      accept=".pdf,.jpg,.jpeg,.png"
                      onChange={handleFileChange}
                      className="max-w-xs mx-auto"
                    />
                    <p className="text-xs text-muted-foreground mt-2">
                      PDF, JPG o PNG - Máximo 10MB
                    </p>
                  </div>

                  {selectedFile && (
                    <div className="flex items-center gap-3 p-3 bg-success/10 rounded-lg">
                      <CheckCircle2 className="h-5 w-5 text-success" />
                      <div className="flex-1 min-w-0">
                        <p className="font-medium truncate">{selectedFile.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {(selectedFile.size / 1024 / 1024).toFixed(2)} MB
                        </p>
                      </div>
                    </div>
                  )}
                </div>

                <Button 
                  className="w-full gradient-primary shadow-primary"
                  onClick={handleUpload}
                  disabled={!selectedFile}
                >
                  <Upload className="mr-2 h-4 w-4" />
                  Subir Contrato
                </Button>

                <div className="text-sm text-muted-foreground">
                  <h4 className="font-medium text-foreground mb-2">Instrucciones:</h4>
                  <ul className="list-disc list-inside space-y-1">
                    <li>Asegúrate de que el documento esté firmado</li>
                    <li>La imagen debe ser legible y clara</li>
                    <li>Incluye todas las páginas del contrato</li>
                  </ul>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
