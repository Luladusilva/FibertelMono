import { Link } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

export default function Unauthorized() {
  return (
    <div className="min-h-screen flex items-center justify-center p-8 bg-background">
      <Card className="max-w-md w-full">
        <CardHeader>
          <div className="flex justify-center mb-4">
            <ShieldAlert className="h-12 w-12 text-destructive" />
          </div>
          <CardTitle>Acceso denegado</CardTitle>
          <CardDescription>
            Solo los administradores pueden acceder al panel. Si tienes una cuenta de cliente, usa el portal del cliente en el puerto 5173.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button asChild className="w-full gradient-primary shadow-primary">
            <Link to="/login">Volver al login</Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
