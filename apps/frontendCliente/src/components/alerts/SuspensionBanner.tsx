import { AlertTriangle, CreditCard } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Link } from 'react-router-dom';

interface SuspensionBannerProps {
  hasOverdueInvoice: boolean;
  totalDebt: number;
}

export function SuspensionBanner({ hasOverdueInvoice, totalDebt }: SuspensionBannerProps) {
  if (!hasOverdueInvoice) return null;

  return (
    <div className="relative overflow-hidden rounded-xl gradient-danger p-4 text-destructive-foreground shadow-lg animate-slide-up">
      <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNDAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PGRlZnM+PHBhdHRlcm4gaWQ9ImdyaWQiIHdpZHRoPSI0MCIgaGVpZ2h0PSI0MCIgcGF0dGVyblVuaXRzPSJ1c2VyU3BhY2VPblVzZSI+PHBhdGggZD0iTSAwIDEwIEwgNDAgMTAgTSAxMCAwIEwgMTAgNDAgTSAwIDIwIEwgNDAgMjAgTSAyMCAwIEwgMjAgNDAgTSAwIDMwIEwgNDAgMzAgTSAzMCAwIEwgMzAgNDAiIGZpbGw9Im5vbmUiIHN0cm9rZT0icmdiYSgyNTUsMjU1LDI1NSwwLjA1KSIgc3Ryb2tlLXdpZHRoPSIxIi8+PC9wYXR0ZXJuPjwvZGVmcz48cmVjdCB3aWR0aD0iMTAwJSIgaGVpZ2h0PSIxMDAlIiBmaWxsPSJ1cmwoI2dyaWQpIi8+PC9zdmc+')] opacity-30" />
      
      <div className="relative flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/20">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div>
            <h3 className="font-display font-semibold">
              ⚠️ Servicio en riesgo de corte
            </h3>
            <p className="text-sm opacity-90">
              Tienes una deuda de{' '}
              <span className="font-semibold">S/ {totalDebt.toFixed(2)}</span> vencida.
              Paga ahora para evitar cargos adicionales.
            </p>
          </div>
        </div>
        
        <Button
          asChild
          variant="secondary"
          className="shrink-0 bg-white text-destructive hover:bg-white/90"
        >
          <Link to="/pagos">
            <CreditCard className="mr-2 h-4 w-4" />
            Pagar Ahora
          </Link>
        </Button>
      </div>
    </div>
  );
}
