import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Loader2, Wifi } from 'lucide-react';

const Index = () => {
  const { isAuthenticated, isLoading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!isLoading) {
      if (isAuthenticated) {
        navigate('/dashboard');
      } else {
        navigate('/login');
      }
    }
  }, [isAuthenticated, isLoading, navigate]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="text-center">
        <div className="flex justify-center mb-6">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl gradient-primary shadow-primary animate-pulse-slow">
            <Wifi className="h-8 w-8 text-primary-foreground" />
          </div>
        </div>
        <Loader2 className="h-6 w-6 animate-spin mx-auto mb-4 text-primary" />
        <p className="text-muted-foreground">Cargando...</p>
      </div>
    </div>
  );
};

export default Index;
