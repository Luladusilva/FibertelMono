import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { servicesApi, Service } from '@/lib/api';
import { useToast } from '@/hooks/use-toast';
import { 
  Headphones, 
  Send,
  Loader2,
  Phone,
  Mail,
  MessageCircle,
  Clock
} from 'lucide-react';

export default function Soporte() {
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    subject: '',
    deviceId: '',
    description: '',
  });

  const { data: services } = useQuery<Service[]>({
    queryKey: ['services'],
    queryFn: () => servicesApi.getMyServices(),
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.subject.trim() || !formData.description.trim()) {
      toast({
        variant: 'destructive',
        title: 'Campos requeridos',
        description: 'Por favor completa todos los campos',
      });
      return;
    }

    setIsSubmitting(true);

    // Simulate API call
    await new Promise((resolve) => setTimeout(resolve, 1500));

    toast({
      title: 'Reporte enviado',
      description: 'Nuestro equipo técnico se pondrá en contacto contigo pronto',
    });

    setFormData({ subject: '', deviceId: '', description: '' });
    setIsSubmitting(false);
  };

  const contactMethods = [
    {
      icon: Phone,
      title: 'Teléfono',
      value: '01 234 5678',
      description: 'Lun - Vie: 8am - 8pm',
    },
    {
      icon: Mail,
      title: 'Email',
      value: 'soporte@fibertel.com',
      description: 'Respuesta en 24h',
    },
    {
      icon: MessageCircle,
      title: 'WhatsApp',
      value: '+51 999 888 777',
      description: 'Atención inmediata',
    },
  ];

  return (
    <DashboardLayout 
      title="Soporte Técnico" 
      description="Reporta problemas y obtén ayuda"
    >
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Report Form */}
        <div className="lg:col-span-2">
          <Card>
            <CardHeader>
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg gradient-primary">
                  <Headphones className="h-5 w-5 text-primary-foreground" />
                </div>
                <div>
                  <CardTitle className="font-display">Crear Reporte</CardTitle>
                  <CardDescription>
                    Describe tu problema y te ayudaremos a resolverlo
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="space-y-2">
                  <Label htmlFor="subject">Asunto *</Label>
                  <Input
                    id="subject"
                    placeholder="Ej: Sin conexión a internet"
                    value={formData.subject}
                    onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                    disabled={isSubmitting}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="deviceId">Dispositivo Afectado</Label>
                  <Select
                    value={formData.deviceId}
                    onValueChange={(value) => setFormData({ ...formData, deviceId: value })}
                    disabled={isSubmitting}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Seleccionar dispositivo (opcional)" />
                    </SelectTrigger>
                    <SelectContent>
                      {services?.map((service) => (
                        <SelectItem key={service.id} value={service.unms_device_id || service.id}>
                          {service.plan.name} - {service.unms_device_id || 'Sin ID'}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-muted-foreground">
                    Seleccionar el dispositivo ayuda al diagnóstico técnico
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="description">Descripción del Problema *</Label>
                  <Textarea
                    id="description"
                    placeholder="Describe detalladamente el problema que estás experimentando..."
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    disabled={isSubmitting}
                    rows={5}
                  />
                </div>

                <Button 
                  type="submit" 
                  className="w-full gradient-primary shadow-primary"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Enviando...
                    </>
                  ) : (
                    <>
                      <Send className="mr-2 h-4 w-4" />
                      Enviar Reporte
                    </>
                  )}
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>

        {/* Contact Info */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="font-display text-base">Otros Canales de Soporte</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {contactMethods.map((method, index) => (
                <div key={index} className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10">
                    <method.icon className="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <p className="font-medium">{method.title}</p>
                    <p className="text-sm font-semibold text-primary">{method.value}</p>
                    <p className="text-xs text-muted-foreground">{method.description}</p>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card className="bg-muted/50">
            <CardContent className="py-6">
              <div className="flex items-start gap-3">
                <Clock className="h-5 w-5 text-primary shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-medium mb-1">Horario de Atención</h4>
                  <p className="text-sm text-muted-foreground">
                    Lunes a Viernes: 8:00 AM - 8:00 PM
                  </p>
                  <p className="text-sm text-muted-foreground">
                    Sábados: 9:00 AM - 2:00 PM
                  </p>
                  <p className="text-sm text-muted-foreground">
                    Domingos y Feriados: Cerrado
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="py-6 text-center">
              <p className="text-sm text-muted-foreground mb-2">
                ¿Emergencia técnica?
              </p>
              <p className="font-display font-bold text-lg">
                Llama al 0800-12345
              </p>
              <p className="text-xs text-muted-foreground">
                Línea gratuita 24/7
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
}
