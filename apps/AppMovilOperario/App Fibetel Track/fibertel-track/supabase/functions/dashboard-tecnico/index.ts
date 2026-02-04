// Usamos el importador compatible con Deno 2
import { createClient } from 'npm:@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

// En Deno 2, el servidor ya viene integrado
Deno.serve(async (req) => {
  
  // 1. CORS
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    // 2. Leer Body
    const { serviceId } = await req.json()

    // 3. Cliente Supabase
    // Asegúrate de que tu .env tenga estos nombres exactos
    const supabaseUrl = Deno.env.get('SUPABASE_URL')
    const supabaseKey = Deno.env.get('SUPABASE_ANON_KEY')

    if (!supabaseUrl || !supabaseKey) {
      throw new Error('Faltan variables de entorno (SUPABASE_URL o KEY)')
    }

    const supabaseClient = createClient(supabaseUrl, supabaseKey, { 
      db: { schema: 'cerlum' } 
    })

    // 4. Consulta DB
    const { data: serviceData, error: dbError } = await supabaseClient
      .from('services')
      .select(`
        id,
        address_text,
        status,
        uisp_service_id,
        customers ( full_name, phone, document_number ),
        plans ( name, download_speed )
      `)
      .eq('id', serviceId)
      .single()

    if (dbError) throw dbError
    if (!serviceData) throw new Error('Servicio no encontrado')

    // 5. Simulación (esto lo cambiarás luego)
    const uispSignal = -55
    const estadoRed = 'online'

    // 6. Respuesta
    const respuesta = {
      cliente: serviceData.customers.full_name,
      plan: serviceData.plans.name,
      velocidad: `${serviceData.plans.download_speed} Mb`,
      direccion: serviceData.address_text,
      tecnico: {
        senal: `${uispSignal} dBm`,
        estado: estadoRed,
        color: uispSignal > -60 ? 'green' : 'red',
        mensaje: uispSignal > -60 ? 'Señal Excelente' : 'Revisar Antena'
      }
    }

    return new Response(JSON.stringify(respuesta), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    })

  } catch (error) {
    // --- AQUÍ ESTÁ EL REPORTE DE ERRORES DETALLADO ---
    console.error(">>> ERROR DETALLADO:", error);
    
    const msg = error instanceof Error ? error.message : String(error);
    
    return new Response(JSON.stringify({ 
      error: "Ocurrió un error procesando la solicitud",
      mensaje: msg,
      detalle: error 
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 400,
    })
  }
})