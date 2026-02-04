import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { SkeletonTable } from '@/components/ui/skeleton-card';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from '@/components/ui/table';
import { documentsApi, invoicesApi, ElectronicDocument, DebtSummary, DebtItem } from '@/lib/api';
import { 
  FileText, 
  Download, 
  Search,
  FileCode,
  ExternalLink,
  FolderOpen
} from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { es } from 'date-fns/locale';

export default function Documentos() {
  const [searchInvoice, setSearchInvoice] = useState('');
  const [selectedInvoiceId, setSelectedInvoiceId] = useState<string | null>(null);

  const { data: debts } = useQuery<DebtSummary>({
    queryKey: ['debts'],
    queryFn: () => invoicesApi.getMyDebts(),
  });

  const { data: documents, isLoading: documentsLoading } = useQuery<ElectronicDocument[]>({
    queryKey: ['documents', selectedInvoiceId],
    queryFn: () => documentsApi.getByInvoice(selectedInvoiceId!),
    enabled: !!selectedInvoiceId,
  });

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchInvoice.trim()) {
      setSelectedInvoiceId(searchInvoice.trim());
    }
  };

  const openDocument = (url: string) => {
    window.open(url, '_blank');
  };

  return (
    <DashboardLayout 
      title="Documentos" 
      description="Facturación electrónica (Nubefact)"
    >
      <div className="space-y-6">
        {/* Search Card */}
        <Card>
          <CardHeader>
            <CardTitle className="font-display">Buscar Documentos Electrónicos</CardTitle>
            <CardDescription>
              Ingresa el ID de la factura para ver sus comprobantes
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSearch} className="flex gap-4">
              <div className="flex-1">
                <Input
                  placeholder="ID de Factura"
                  value={searchInvoice}
                  onChange={(e) => setSearchInvoice(e.target.value)}
                />
              </div>
              <Button type="submit" className="gradient-primary shadow-primary">
                <Search className="mr-2 h-4 w-4" />
                Buscar
              </Button>
            </form>

            {/* Quick Select from pending invoices */}
            {debts && debts.items.length > 0 && (
              <div className="mt-4">
                <p className="text-sm text-muted-foreground mb-2">O selecciona una factura:</p>
                <div className="flex flex-wrap gap-2">
                  {debts.items.slice(0, 5).map((invoice: DebtItem) => (
                    <Button
                      key={invoice.id}
                      variant="outline"
                      size="sm"
                      onClick={() => setSelectedInvoiceId(invoice.id)}
                      className={selectedInvoiceId === invoice.id ? 'border-primary' : ''}
                    >
                      #{invoice.invoice_number ?? invoice.period ?? invoice.id.slice(0, 8)}
                    </Button>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Documents Table */}
        {selectedInvoiceId && (
          <Card>
            <CardHeader>
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg gradient-primary">
                  <FolderOpen className="h-5 w-5 text-primary-foreground" />
                </div>
                <div>
                  <CardTitle className="font-display">Comprobantes Electrónicos</CardTitle>
                  <CardDescription>
                    Documentos para la factura seleccionada
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {documentsLoading ? (
                <SkeletonTable rows={3} />
              ) : !documents || documents.length === 0 ? (
                <div className="text-center py-12">
                  <FileText className="h-16 w-16 mx-auto mb-4 text-muted-foreground opacity-50" />
                  <h3 className="font-display text-lg font-semibold mb-2">
                    Sin documentos
                  </h3>
                  <p className="text-muted-foreground">
                    No hay comprobantes electrónicos para esta factura
                  </p>
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Tipo</TableHead>
                      <TableHead>Fecha</TableHead>
                      <TableHead className="text-right">Acciones</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {documents.map((doc) => (
                      <TableRow key={doc.id}>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <FileText className="h-4 w-4 text-primary" />
                            <span className="font-medium capitalize">
                              {doc.document_type}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell>
                          {format(parseISO(doc.created_at), 'dd MMM yyyy, HH:mm', { locale: es })}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-2">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => openDocument(doc.pdf_url)}
                            >
                              <Download className="mr-2 h-4 w-4" />
                              PDF
                              <ExternalLink className="ml-2 h-3 w-3" />
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => openDocument(doc.xml_url)}
                            >
                              <FileCode className="mr-2 h-4 w-4" />
                              XML
                              <ExternalLink className="ml-2 h-3 w-3" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        )}

        {/* Info Card */}
        <Card className="bg-muted/50">
          <CardContent className="py-6">
            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-primary/10">
                <FileText className="h-6 w-6 text-primary" />
              </div>
              <div>
                <h3 className="font-display font-semibold mb-1">
                  Sobre la Facturación Electrónica
                </h3>
                <p className="text-sm text-muted-foreground">
                  Los comprobantes electrónicos son documentos válidos ante SUNAT. 
                  Puedes descargar el PDF para impresión y el XML como respaldo digital. 
                  Estos documentos están disponibles una vez que la factura ha sido emitida.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
