import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, KeyboardAvoidingView, Platform, Alert, ScrollView } from 'react-native';
import { router } from 'expo-router';
import { supabase } from '../lib/supabase';

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const showAlert = (title: string, msg: string) => {
    if (Platform.OS === 'web') alert(msg);
    else Alert.alert(title, msg);
  };

  const handleForgotPassword = async () => {
    let resetEmail = email.trim();

    if (Platform.OS === 'web') {
      const prompted = window.prompt('Masukkan email Anda untuk reset kata sandi:', resetEmail);
      if (prompted === null) return; // user cancelled
      resetEmail = prompted.trim();
    }

    if (!resetEmail) {
      showAlert('Error', 'Harap masukkan email terlebih dahulu.');
      return;
    }

    try {
      const { error } = await supabase.auth.resetPasswordForEmail(resetEmail);
      if (error) {
        showAlert('Gagal', `Gagal mengirim email reset: ${error.message}`);
      } else {
        showAlert('Berhasil', `Link reset kata sandi telah dikirim ke ${resetEmail}. Silakan cek inbox Anda.`);
      }
    } catch (err: any) {
      showAlert('Error', err.message ?? 'Terjadi kesalahan.');
    }
  };

  const handleLogin = async () => {
    if (!email || !password) {
      showAlert('Error', 'Harap masukkan email dan password.');
      return;
    }

    setLoading(true);

    try {
      const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (authError) {
        showAlert('Gagal', authError.message);
        setLoading(false);
        return;
      }

      if (authData.user) {
        const { data: profile, error: profileError } = await supabase
          .from('profiles')
          .select('is_active, role')
          .eq('id', authData.user.id)
          .single();

        if (profileError) {
          showAlert('Error', `Gagal memuat profil: ${profileError.message}`);
          await supabase.auth.signOut();
          setLoading(false);
          return;
        }

        if (!profile) {
          showAlert('Error', 'Data profil tidak ditemukan. Silakan hubungi admin.');
          await supabase.auth.signOut();
          setLoading(false);
          return;
        }

        if (profile.role === 'admin') {
          if (Platform.OS !== 'web') {
            showAlert('Akses Ditolak', 'Panel Admin hanya dapat diakses melalui website (Desktop/Laptop).');
            await supabase.auth.signOut();
            setLoading(false);
            return;
          }
          router.replace('/admin');
        } else if (profile.is_active) {
          router.replace('/dashboard');
        } else {
          const msg = 'Akun Anda belum aktif karena pembayaran belum diverifikasi. Silakan selesaikan pembayaran.';
          showAlert('Perhatian', msg);
          router.replace('/checkout');
        }
      }
    } catch (err: any) {
      showAlert('Error', err.message ?? 'Terjadi kesalahan saat login.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      <ScrollView contentContainerStyle={styles.scrollContainer}>
        <View style={styles.card}>
          <Text style={styles.title}>Masuk ke LokA</Text>
          <Text style={styles.subtitle}>Selamat datang kembali! Lanjutkan pembelajaran Anda.</Text>

          <View style={styles.inputContainer}>
            <Text style={styles.label}>Email</Text>
            <TextInput
              style={styles.input}
              placeholder="Masukkan email"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
            />
          </View>

          <View style={styles.inputContainer}>
            <Text style={styles.label}>Password</Text>
            <TextInput
              style={styles.input}
              placeholder="Masukkan password"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
            />
          </View>

          <TouchableOpacity style={styles.forgotPassword} onPress={handleForgotPassword}>
            <Text style={styles.forgotPasswordText}>Lupa Kata Sandi?</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.loginBtn} onPress={handleLogin} disabled={loading}>
            <Text style={styles.loginBtnText}>{loading ? 'Memproses...' : 'Masuk'}</Text>
          </TouchableOpacity>

          <View style={styles.registerContainer}>
            <Text style={styles.registerText}>Belum punya akun? </Text>
            <TouchableOpacity onPress={() => router.push('/register')}>
              <Text style={styles.registerLink}>Daftar di sini</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFF8F0',
  },
  scrollContainer: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  card: {
    width: '100%',
    maxWidth: 400,
    backgroundColor: '#FFF',
    padding: 30,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#2A1711',
    marginBottom: 8,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 14,
    color: '#555',
    marginBottom: 30,
    textAlign: 'center',
  },
  inputContainer: {
    marginBottom: 16,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: '#DDD',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    color: '#333',
    backgroundColor: '#FAFAFA',
  },
  forgotPassword: {
    alignSelf: 'flex-end',
    marginBottom: 24,
  },
  forgotPasswordText: {
    fontSize: 14,
    color: '#8B4513',
    fontWeight: '500',
  },
  loginBtn: {
    backgroundColor: '#8B4513',
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 20,
  },
  loginBtnText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
  registerContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
  },
  registerText: {
    color: '#555',
    fontSize: 14,
  },
  registerLink: {
    color: '#8B4513',
    fontSize: 14,
    fontWeight: 'bold',
  },
});
