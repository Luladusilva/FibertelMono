import React, { useState, useEffect } from 'react';
import { View, Text, FlatList, ActivityIndicator } from 'react-native';
import { Camera, Clock, Package } from 'lucide-react-native';
import { supabase } from '../lib/supabase';

type AuditEntry = {
  id: string;
  loan_date: string;
  returned: boolean;
  tool: {
    name: string;
    code: string;
  };
  technician: {
    full_name: string;
  };
};

export default function AuditLog() {
  const [logs, setLogs] = useState<AuditEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchLogs();
  }, []);

  const fetchLogs = async () => {
    try {
      const { data, error } = await supabase
        .schema('cerlum')
        .from('tool_loans')
        .select(`
          id,
          loan_date,
          returned,
          tool:tools(name, code),
          technician:technicians(full_name)
        `)
        .order('loan_date', { ascending: false });

      if (error) throw error;
      setLogs(data as any);
    } catch (error) {
      console.error('Error fetching audit logs:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <View className="flex-1 justify-center items-center bg-slate-50">
        <ActivityIndicator size="large" color="#003366" />
      </View>
    );
  }

  return (
    <View className="flex-1 bg-slate-50">
      <View className="p-4 bg-white border-b border-slate-200">
        <Text className="text-lg font-bold text-slate-900">Auditoría de Materiales</Text>
        <Text className="text-slate-500">Registro cronológico de retiros de stock</Text>
      </View>

      <FlatList
        data={logs}
        keyExtractor={item => item.id}
        contentContainerStyle={{ padding: 16 }}
        ListEmptyComponent={<Text className="text-center text-slate-400 mt-10">No hay registros</Text>}
        renderItem={({ item }) => (
          <View className="flex-row mb-6 relative">
             {/* Timeline Line */}
             <View className="absolute left-[19px] top-8 bottom-[-24px] w-0.5 bg-slate-200" />
             
             {/* Icon */}
             <View className={`bg-white border-2 ${item.returned ? 'border-green-600' : 'border-blue-600'} rounded-full w-10 h-10 justify-center items-center z-10 mr-4`}>
                <Package size={20} color={item.returned ? '#16a34a' : '#003366'} />
             </View>

             {/* Content */}
             <View className="flex-1 bg-white p-4 rounded-xl shadow-sm border border-slate-100">
                <View className="flex-row justify-between items-start mb-2">
                   <Text className="font-bold text-slate-800 text-lg">{item.technician.full_name}</Text>
                   <View className="flex-row items-center">
                      <Clock size={12} color="#94a3b8" />
                      <Text className="text-xs text-slate-400 ml-1">
                         {new Date(item.loan_date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </Text>
                   </View>
                </View>

                <Text className="text-slate-600 mb-2">
                   {item.returned ? 'Devolvió' : 'Retiró'} <Text className="font-bold text-blue-700">1x {item.tool.name}</Text>
                   <Text className="text-xs text-slate-400"> ({item.tool.code})</Text>
                </Text>

                {/* Evidence mock - in real app would be a URL column */}
                <View className="mt-2 bg-slate-100 p-2 rounded-lg flex-row items-center border border-slate-200 border-dashed">
                   <Camera size={16} color="#64748b" />
                   <Text className="text-xs text-slate-500 ml-2">Evidencia Fotográfica (Simulada)</Text>
                </View>
             </View>
          </View>
        )}
      />
    </View>
  );
}
