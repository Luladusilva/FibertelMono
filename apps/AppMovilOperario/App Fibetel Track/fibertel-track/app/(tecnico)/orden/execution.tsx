import { router, useLocalSearchParams } from 'expo-router';
import { AlertTriangle, ArrowLeft, CheckCircle2, ChevronDown, Server, Signal } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Modal, ScrollView, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../../../context/AuthContext';
import { supabase } from '../../../lib/supabase';
import { Database } from '../../../types/database';

type TicketDetail = Database['cerlum']['Tables']['tickets']['Row'] & {
  customer: Database['cerlum']['Tables']['customers']['Row'] | null;
  service: (Database['cerlum']['Tables']['services']['Row'] & {
    invoices: Database['cerlum']['Tables']['invoices']['Row'][];
  }) | null;
};

type Nap = Database['cerlum']['Tables']['naps']['Row'];
type NapPort = Database['cerlum']['Tables']['nap_ports']['Row'];

export default function ExecutionScreen() {
  const { user } = useAuth();
  const { orderId } = useLocalSearchParams();
  const [ticket, setTicket] = useState<TicketDetail | null>(null);
  const [loading, setLoading] = useState(true);
  
  // Infrastructure State
  const [naps, setNaps] = useState<Nap[]>([]);
  const [selectedNap, setSelectedNap] = useState<Nap | null>(null);
  const [napPorts, setNapPorts] = useState<NapPort[]>([]);
  const [selectedPortId, setSelectedPortId] = useState<string | null>(null);
  const [napModalVisible, setNapModalVisible] = useState(false);
  const [loadingPorts, setLoadingPorts] = useState(false);

  // Execution Data
  const [signalDbm, setSignalDbm] = useState('');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    fetchData();
  }, [orderId]);

  useEffect(() => {
    if (selectedNap) {
      fetchPorts(selectedNap.id);
    } else {
      setNapPorts([]);
    }
  }, [selectedNap]);

  const fetchData = async () => {
    try {
      setLoading(true);
      
      // 1. Fetch Ticket
      const { data: ticketData, error: ticketError } = await supabase
        .schema('cerlum')
        .from('tickets')
        .select(`
          *,
          customer:customers(*),
          service:services(
            *,
            invoices(*)
          )
        `)
        .eq('id', orderId)
        .single();

      if (ticketError) throw ticketError;
      setTicket(ticketData as TicketDetail);

      // 2. Fetch NAPs
      const { data: napsData, error: napsError } = await supabase
        .schema('cerlum')
        .from('naps')
        .select('*')
        .order('name');

      if (napsError) throw napsError;
      setNaps(napsData || []);
      
      if (napsData && napsData.length > 0) {
        // Auto-select first NAP or logic to find nearest
        setSelectedNap(napsData[0]);
      }

    } catch (error) {
      console.error('Error fetching data:', error);
      Alert.alert('Error', 'No se pudo cargar la información.');
    } finally {
      setLoading(false);
    }
  };

  const fetchPorts = async (napId: string) => {
    try {
      setLoadingPorts(true);
      const { data, error } = await supabase
        .schema('cerlum')
        .from('nap_ports')
        .select('*')
        .eq('nap_id', napId)
        .order('port_number');

      if (error) throw error;
      setNapPorts(data || []);
    } catch (error) {
      console.error('Error fetching ports:', error);
      Alert.alert('Error', 'No se pudieron cargar los puertos del NAP.');
    } finally {
      setLoadingPorts(false);
    }
  };

  const handlePortSelect = (port: NapPort) => {
    if (port.status !== 'free') {
      Alert.alert('Puerto Ocupado', '⛔ Este puerto ya está en uso. Por favor seleccione otro.');
      return;
    }
    setSelectedPortId(port.id);
  };

  const handleComplete = async () => {
    if (!selectedPortId) {
      Alert.alert('Selección Requerida', 'Debe seleccionar un puerto NAP para finalizar.');
      return;
    }
    if (!signalDbm) {
        Alert.alert('Datos Requeridos', 'Ingrese la señal (dBm).');
        return;
    }
    
    const signalValue = parseFloat(signalDbm.replace(',', '.'));
    if (isNaN(signalValue)) {
        Alert.alert('Error', 'El valor de señal no es válido.');
        return;
    }

    try {
      setLoading(true);
      
      // 1. Create Ticket Execution Record
      const { error: execError } = await supabase
        .schema('cerlum')
        .from('ticket_executions')
        .insert({
            ticket_id: ticket!.id,
            nap_port_id: selectedPortId,
            signal_dbm: signalValue,
            notes: notes || null,
            photos_urls: [] // Pending: Add photo upload logic
        });

      if (execError) throw execError;

      // 2. Update Port Status
      const { error: portError } = await supabase
        .schema('cerlum')
        .from('nap_ports')
        .update({ 
            status: 'occupied',
            connected_service_id: ticket?.service?.id
        })
        .eq('id', selectedPortId);

      if (portError) throw portError;

      // 3. Update Ticket Status
      const { error: ticketError } = await supabase
        .schema('cerlum')
        .from('tickets')
        .update({ 
          status: 'completed',
          description: `${ticket?.description || ''}\n\n[INSTALACIÓN COMPLETADA]\nNAP: ${selectedNap?.code}\nPuerto ID: ${selectedPortId}`
        })
        .eq('id', orderId);

      if (ticketError) throw ticketError;

      // 4. Activate Service
      if (ticket?.service?.id) {
        const { error: serviceError } = await supabase
          .schema('cerlum')
          .from('services')
          .update({ status: 'active' })
          .eq('id', ticket.service.id);

        if (serviceError) throw serviceError;
      }

      Alert.alert('Éxito', 'Orden completada y sincronizada.', [
        { text: 'OK', onPress: () => router.back() }
      ]);
    } catch (error: any) {
      Alert.alert('Error', error.message);
    } finally {
      setLoading(false);
    }
  };

  const hasDebt = (ticket?.service?.invoices || []).some(inv => inv.status === 'pending');

  if (loading && !ticket) {
    return (
      <SafeAreaView className="flex-1 justify-center items-center bg-slate-50">
        <ActivityIndicator size="large" color="#003366" />
      </SafeAreaView>
    );
  }

  if (!ticket) {
    return (
      <SafeAreaView className="flex-1 justify-center items-center">
        <Text>Orden no encontrada</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-slate-50">
      <View className="flex-row items-center p-4 bg-white shadow-sm">
        <TouchableOpacity onPress={() => router.back()} className="mr-4">
          <ArrowLeft size={24} color="#0f172a" />
        </TouchableOpacity>
        <View>
          <Text className="text-lg font-bold text-slate-900">Ejecución de Orden</Text>
          <Text className="text-sm text-slate-500">#{ticket.id.substring(0, 8).toUpperCase()} - {ticket.customer?.full_name}</Text>
        </View>
      </View>

      <ScrollView className="flex-1 p-4">
        {/* Client Info Card */}
        <View className="bg-white p-4 rounded-xl shadow-sm mb-6">
          <Text className="text-xs font-bold text-slate-500 uppercase mb-2">Datos del Cliente</Text>
          <Text className="text-lg font-semibold text-slate-900 mb-1">{ticket.customer?.full_name}</Text>
          <Text className="text-slate-600 mb-2">{ticket.service?.address_text || 'Sin dirección registrada'}</Text>
          {hasDebt && (
             <View className="bg-red-50 border border-red-100 p-2 rounded-lg flex-row items-center">
                <AlertTriangle size={16} color="#ef4444" />
                <Text className="text-red-700 ml-2 font-medium">Cliente registra deuda pendiente</Text>
             </View>
          )}
        </View>

        {/* Infrastructure Section */}
        <View className="mb-6">
          <Text className="text-lg font-bold text-slate-900 mb-3">Infraestructura (NAPs)</Text>
          
          <View className="bg-white p-4 rounded-xl shadow-sm">
            {/* NAP Selector */}
            <TouchableOpacity 
                onPress={() => setNapModalVisible(true)}
                className="flex-row items-center justify-between border border-slate-200 rounded-lg p-3 mb-4 bg-slate-50"
            >
                <View className="flex-row items-center">
                    <Server size={20} color="#003366" />
                    <Text className="ml-2 font-bold text-slate-700">
                        {selectedNap ? `${selectedNap.name} - ${selectedNap.zone || ''}` : 'Seleccionar NAP'}
                    </Text>
                </View>
                <ChevronDown size={20} color="#64748b" />
            </TouchableOpacity>

            <Text className="text-xs text-slate-500 mb-2">Seleccione Puerto Disponible:</Text>
            
            {loadingPorts ? (
                <ActivityIndicator className="py-4" color="#003366" />
            ) : napPorts.length === 0 ? (
                <Text className="text-slate-400 italic text-center py-4">No hay puertos configurados en este NAP</Text>
            ) : (
                <View className="flex-row flex-wrap justify-between gap-2">
                {napPorts.map((port) => (
                    <TouchableOpacity
                    key={port.id}
                    onPress={() => handlePortSelect(port)}
                    className={`w-[22%] aspect-square justify-center items-center rounded-lg border-2 
                        ${port.status !== 'free'
                        ? 'bg-slate-100 border-slate-200 opacity-50' 
                        : selectedPortId === port.id 
                            ? 'bg-green-100 border-green-500' 
                            : 'bg-white border-slate-200'
                        }`}
                    >
                    <Text className={`font-bold ${port.status !== 'free' ? 'text-slate-400' : 'text-slate-700'}`}>
                        {port.port_number}
                    </Text>
                    {port.status !== 'free' && <View className="w-2 h-2 bg-red-400 rounded-full mt-1" />}
                    </TouchableOpacity>
                ))}
                </View>
            )}
          </View>
        </View>

        {/* Technical Data Section */}
        <View className="mb-6">
            <Text className="text-lg font-bold text-slate-900 mb-3">Datos Técnicos</Text>
            <View className="bg-white p-4 rounded-xl shadow-sm">
                <View className="mb-4">
                    <Text className="text-slate-600 mb-1 font-medium">Señal (dBm) <Text className="text-red-500">*</Text></Text>
                    <View className="flex-row items-center border border-slate-200 rounded-lg px-3 bg-slate-50">
                        <Signal size={18} color="#64748b" />
                        <TextInput 
                            className="flex-1 py-3 px-2 text-slate-900"
                            placeholder="-20.5"
                            keyboardType="numeric"
                            value={signalDbm}
                            onChangeText={setSignalDbm}
                        />
                    </View>
                </View>

                <View>
                    <Text className="text-slate-600 mb-1 font-medium">Notas de Instalación</Text>
                    <TextInput 
                        className="border border-slate-200 rounded-lg p-3 bg-slate-50 text-slate-900 h-24"
                        placeholder="Detalles adicionales..."
                        multiline
                        textAlignVertical="top"
                        value={notes}
                        onChangeText={setNotes}
                    />
                </View>
            </View>
        </View>

        <TouchableOpacity 
          className={`py-4 rounded-xl items-center shadow-sm mb-8 ${selectedPortId !== null && signalDbm ? 'bg-blue-700' : 'bg-slate-300'}`}
          onPress={handleComplete}
          disabled={!selectedPortId || !signalDbm || loading}
        >
          {loading ? (
             <ActivityIndicator color="white" />
          ) : (
            <View className="flex-row items-center">
              <CheckCircle2 size={20} color="white" />
              <Text className="text-white font-bold text-lg ml-2">FINALIZAR INSTALACIÓN</Text>
            </View>
          )}
        </TouchableOpacity>
      </ScrollView>

      {/* NAP Selection Modal */}
      <Modal
        visible={napModalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setNapModalVisible(false)}
      >
        <View className="flex-1 bg-black/50 justify-end">
            <View className="bg-white rounded-t-3xl h-[70%] p-4">
                <View className="flex-row justify-between items-center mb-4 pb-4 border-b border-slate-100">
                    <Text className="text-xl font-bold text-slate-900">Seleccionar NAP</Text>
                    <TouchableOpacity onPress={() => setNapModalVisible(false)}>
                        <Text className="text-blue-600 font-medium">Cerrar</Text>
                    </TouchableOpacity>
                </View>
                
                <FlatList
                    data={naps}
                    keyExtractor={item => item.id}
                    renderItem={({ item }) => (
                        <TouchableOpacity 
                            className={`p-4 rounded-xl mb-3 border ${selectedNap?.id === item.id ? 'bg-blue-50 border-blue-500' : 'bg-slate-50 border-slate-200'}`}
                            onPress={() => {
                                setSelectedNap(item);
                                setNapModalVisible(false);
                            }}
                        >
                            <View className="flex-row items-center justify-between">
                                <View>
                                    <Text className="font-bold text-slate-900 text-lg">{item.name}</Text>
                                    <Text className="text-slate-500">{item.zone || 'Sin zona'}</Text>
                                </View>
                                {selectedNap?.id === item.id && <CheckCircle2 size={20} color="#2563eb" />}
                            </View>
                        </TouchableOpacity>
                    )}
                />
            </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}