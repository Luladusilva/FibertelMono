import { router } from 'expo-router';
import { Loader2 } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { Image, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../../context/AuthContext';

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const { signIn, isLoading, user } = useAuth();

  useEffect(() => {
    if (user) {
      if (user.role === 'admin') router.replace('/(admin)/dashboard');
      else if (user.role === 'supervisor') router.replace('/(supervisor)/dashboard');
      else router.replace('/(tecnico)/attendance-check');
    }
  }, [user]);

  const handleLogin = async () => {
    if (email.trim() && password.trim()) {
      await signIn(email, password);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-slate-900 justify-center items-center px-6">
      <View className="w-full max-w-sm bg-white rounded-2xl p-8 shadow-lg">
        <View className="items-center mb-6">
           <Image 
             source={require('../../assets/images/logo-main.png')}
             className="w-48 h-20"
             resizeMode="contain"
           />
           <Text className="text-slate-500 mt-2 font-medium">Gestión de Operaciones</Text>
        </View>

        <View className="gap-4">
          <View>
            <Text className="text-sm font-medium text-slate-700 mb-1">Email Corporativo</Text>
            <TextInput
              className="w-full border border-slate-300 rounded-lg px-4 py-3 text-slate-900 focus:border-blue-600"
              placeholder="usuario@fibertel.com"
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              keyboardType="email-address"
            />
          </View>

          <View>
            <Text className="text-sm font-medium text-slate-700 mb-1">Contraseña</Text>
            <TextInput
              className="w-full border border-slate-300 rounded-lg px-4 py-3 text-slate-900 focus:border-blue-600"
              placeholder="••••••••"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
            />
          </View>

          <TouchableOpacity
            className="w-full bg-blue-700 py-3 rounded-lg items-center mt-4"
            onPress={handleLogin}
            disabled={isLoading}
          >
            {isLoading ? (
               <Loader2 className="text-white animate-spin" size={24} />
            ) : (
              <Text className="text-white font-bold text-lg">Ingresar</Text>
            )}
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
}
