import { MapPin } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { supabase } from '../lib/supabase';

type ActiveTechnician = {
  id: string;
  technician_id: string;
  location: string | null;
  check_in: string;
  technician: {
    full_name: string;
  };
};

export default function LiveMap() {
  const [activeTechs, setActiveTechs] = useState<ActiveTechnician[]>([]);

  useEffect(() => {
    fetchActiveTechnicians();
    
    // Optional: Realtime subscription could be added here
    const subscription = supabase
      .channel('cerlum:attendances')
      .on('postgres_changes', { event: '*', schema: 'cerlum', table: 'attendances' }, fetchActiveTechnicians)
      .subscribe();

    return () => {
      supabase.removeChannel(subscription);
    };
  }, []);

  const fetchActiveTechnicians = async () => {
    try {
      const { data, error } = await supabase
        .schema('cerlum')
        .from('attendances')
        .select(`
          id,
          technician_id,
          location,
          check_in,
          technician:technicians(full_name)
        `)
        .is('check_out', null);

      if (error) throw error;
      setActiveTechs(data as any);
    } catch (error) {
      console.error('Error fetching active technicians:', error);
    }
  };

  return (
    <View className="flex-1 bg-slate-100">
      <View className="bg-white p-4 shadow-sm z-10">
        <Text className="text-lg font-bold text-slate-900">Mapa en Tiempo Real</Text>
        <Text className="text-slate-500 text-sm">{activeTechs.length} técnicos activos</Text>
      </View>
      
      {/* Mock Map View */}
      <View className="flex-1 justify-center items-center bg-blue-50 relative overflow-hidden">
        <Text className="text-slate-300 text-6xl font-bold absolute top-1/2 left-1/4 -translate-y-1/2 opacity-20">MAP VIEW</Text>
        
        {/* Simulated Pins */}
        {activeTechs.map((tech, index) => {
          // Parse location string "lat, long" if valid, otherwise mock position
          // Assuming location format is "-34.123, -58.123"
          // For visualization on this mock map, we just scatter them
          
          return (
            <View 
              key={tech.id} 
              className="absolute items-center"
              style={{ 
                top: `${40 + (index * 15)}%`, 
                left: `${30 + (index * 20)}%` 
              }}
            >
              <View className="bg-white p-1 rounded-full shadow-md mb-1">
                 <View className="w-8 h-8 bg-blue-600 rounded-full justify-center items-center">
                    <Text className="text-white font-bold text-xs">{tech.technician.full_name.charAt(0)}</Text>
                 </View>
              </View>
              <View className="bg-white px-2 py-1 rounded shadow-sm">
                 <Text className="text-xs font-bold text-slate-700">{tech.technician.full_name}</Text>
                 <Text className="text-[10px] text-slate-500">
                   {new Date(tech.check_in).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                 </Text>
              </View>
            </View>
          );
        })}
      </View>

      <ScrollView className="h-48 bg-white border-t border-slate-200">
        <Text className="p-4 font-bold text-slate-700">Estado de la Flota</Text>
        {activeTechs.map(tech => (
          <View key={tech.id} className="flex-row items-center px-4 py-3 border-b border-slate-100">
             <View className="w-2 h-2 rounded-full bg-green-500 mr-3" />
             <View className="flex-1">
                <Text className="font-semibold text-slate-800">{tech.technician.full_name}</Text>
                <View className="flex-row items-center">
                   <MapPin size={12} color="#64748b" />
                   <Text className="text-xs text-slate-500 ml-1">
                     {tech.location || 'Ubicación pendiente'}
                   </Text>
                </View>
             </View>
             <Text className="text-xs text-slate-400">Online</Text>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}
