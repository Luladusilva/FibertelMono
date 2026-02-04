import { MapPin, User, X } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Modal, Text, TouchableOpacity, View } from 'react-native';
import { supabase } from '../lib/supabase';

type PendingTicket = {
  id: string;
  type: string;
  subject: string;
  customer: {
    full_name: string;
  };
  service: {
    address_text: string;
  } | null;
};

type Technician = {
  id: string;
  full_name: string;
  phone: string | null;
};

export default function DispatchPanel() {
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedTicket, setSelectedTicket] = useState<PendingTicket | null>(null);
  const [tickets, setTickets] = useState<PendingTicket[]>([]);
  const [technicians, setTechnicians] = useState<Technician[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      // Fetch Tickets
      const { data: ticketsData, error: ticketsError } = await supabase
        .schema('cerlum')
        .from('tickets')
        .select(`
          id,
          type,
          subject,
          customer:customers(full_name),
          service:services(address_text)
        `)
        .eq('status', 'open');

      if (ticketsError) throw ticketsError;
      setTickets(ticketsData as any);

      // Fetch Technicians
      const { data: techsData, error: techsError } = await supabase
        .schema('cerlum')
        .from('technicians')
        .select('id, full_name, phone')
        .eq('status', 'active');

      if (techsError) throw techsError;
      setTechnicians(techsData as any);

    } catch (error) {
      console.error('Error fetching dispatch data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAssign = async (techId: string) => {
    if (!selectedTicket) return;

    try {
      const { error } = await supabase
        .schema('cerlum')
        .from('tickets')
        .update({ 
          technician_id: techId,
          status: 'in_progress' 
        })
        .eq('id', selectedTicket.id);

      if (error) throw error;

      Alert.alert('Orden Asignada', `La solicitud ha sido enviada al técnico seleccionado.`);
      setModalVisible(false);
      fetchData(); // Refresh list
    } catch (error: any) {
      Alert.alert('Error', error.message);
    }
  };

  const openAssignModal = (ticket: PendingTicket) => {
    setSelectedTicket(ticket);
    setModalVisible(true);
  };

  return (
    <View className="flex-1 bg-slate-50">
       <View className="p-4 bg-white border-b border-slate-200">
         <Text className="text-lg font-bold text-slate-900">Despacho de Órdenes</Text>
         <Text className="text-slate-500">Solicitudes pendientes de asignación</Text>
       </View>

       {loading ? (
         <View className="flex-1 justify-center items-center">
           <ActivityIndicator size="large" color="#003366" />
         </View>
       ) : (
         <FlatList 
           data={tickets}
           keyExtractor={item => item.id}
           contentContainerStyle={{ padding: 16 }}
           ListEmptyComponent={
             <Text className="text-center text-slate-400 mt-10">No hay órdenes pendientes</Text>
           }
           renderItem={({ item }) => (
             <TouchableOpacity 
               className="bg-white p-4 mb-4 rounded-xl shadow-sm border-l-4 border-blue-600"
               onPress={() => openAssignModal(item)}
             >
               <View className="flex-row justify-between items-start">
                 <View className="flex-1 mr-2">
                   <Text className="text-xs font-bold text-blue-600 uppercase mb-1">
                     {item.type === 'work_order' ? 'Nueva Instalación' : 'Ticket'}
                   </Text>
                   <Text className="text-lg font-bold text-slate-800">{item.customer?.full_name}</Text>
                   <Text className="text-sm text-slate-500 mb-1">{item.subject}</Text>
                 </View>
                 <View className="bg-yellow-100 px-2 py-1 rounded">
                   <Text className="text-xs font-bold text-yellow-800 uppercase">Sin Asignar</Text>
                 </View>
               </View>
               
               <View className="flex-row items-center mt-2">
                 <MapPin size={14} color="#64748b" />
                 <Text className="text-slate-600 ml-1 text-sm">
                   {item.service?.address_text || 'Dirección no especificada'}
                 </Text>
               </View>
               
               <View className="mt-4 bg-slate-50 p-2 rounded items-center">
                  <Text className="text-blue-700 font-bold text-sm">Tocá para asignar técnico</Text>
               </View>
             </TouchableOpacity>
           )}
         />
       )}

       <Modal
         animationType="slide"
         transparent={true}
         visible={modalVisible}
         onRequestClose={() => setModalVisible(false)}
       >
         <View className="flex-1 justify-end bg-black/50">
           <View className="bg-white rounded-t-3xl h-2/3 p-6">
             <View className="flex-row justify-between items-center mb-6">
                <Text className="text-xl font-bold text-slate-900">Asignar Técnico</Text>
                <TouchableOpacity onPress={() => setModalVisible(false)}>
                   <X size={24} color="#64748b" />
                </TouchableOpacity>
             </View>

             <Text className="text-slate-500 mb-4">Seleccione un técnico disponible para {selectedTicket?.customer?.full_name}:</Text>

             <FlatList
               data={technicians}
               keyExtractor={item => item.id}
               renderItem={({ item }) => (
                 <TouchableOpacity 
                   className="flex-row items-center p-4 border-b border-slate-100 active:bg-slate-50"
                   onPress={() => handleAssign(item.id)}
                 >
                   <View className="w-10 h-10 bg-blue-100 rounded-full justify-center items-center mr-4">
                      <User size={20} color="#003366" />
                   </View>
                   <View className="flex-1">
                      <Text className="font-bold text-slate-800">{item.full_name}</Text>
                      <Text className="text-xs text-slate-500">{item.phone || 'Sin teléfono'}</Text>
                   </View>
                   <View className="bg-green-100 px-2 py-1 rounded">
                      <Text className="text-green-800 text-xs font-bold">DISPONIBLE</Text>
                   </View>
                 </TouchableOpacity>
               )}
             />
           </View>
         </View>
       </Modal>
    </View>
  );
}
