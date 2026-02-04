import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { useAuth } from '../context/AuthContext';
import { LogOut, User as UserIcon, Settings, Shield } from 'lucide-react-native';

export default function ProfileView() {
  const { user, signOut } = useAuth();

  return (
    <View className="flex-1 bg-slate-50 px-6 pt-8">
      <View className="items-center mb-8">
        <View className="w-24 h-24 bg-blue-100 rounded-full items-center justify-center mb-4 border-4 border-white shadow-sm">
           <UserIcon size={48} color="#003366" />
        </View>
        <Text className="text-2xl font-bold text-slate-900">{user?.name || 'Usuario'}</Text>
        <Text className="text-slate-500">{user?.email}</Text>
        <View className={`px-3 py-1 rounded-full mt-2 ${
           user?.role === 'admin' ? 'bg-purple-100' : 
           user?.role === 'supervisor' ? 'bg-blue-100' : 'bg-green-100'
        }`}>
          <Text className={`text-xs font-bold uppercase ${
             user?.role === 'admin' ? 'text-purple-800' : 
             user?.role === 'supervisor' ? 'text-blue-800' : 'text-green-800'
          }`}>{user?.role}</Text>
        </View>
      </View>

      <View className="bg-white rounded-2xl p-4 shadow-sm mb-6">
        <TouchableOpacity className="flex-row items-center p-4 border-b border-slate-100">
          <Settings size={20} color="#64748b" />
          <Text className="flex-1 ml-4 text-slate-700 font-medium">Configuración</Text>
        </TouchableOpacity>
        <TouchableOpacity className="flex-row items-center p-4">
          <Shield size={20} color="#64748b" />
          <Text className="flex-1 ml-4 text-slate-700 font-medium">Seguridad y Privacidad</Text>
        </TouchableOpacity>
      </View>

      <TouchableOpacity 
        className="bg-red-50 flex-row items-center justify-center p-4 rounded-xl border border-red-100"
        onPress={signOut}
      >
        <LogOut size={20} color="#ef4444" />
        <Text className="ml-2 text-red-600 font-bold">CERRAR SESIÓN</Text>
      </TouchableOpacity>
      
      <Text className="text-center text-slate-400 text-xs mt-8">Versión 1.0.0 (Build 245)</Text>
    </View>
  );
}
