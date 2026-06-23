import * as DocumentPicker from 'expo-document-picker';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Platform, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { supabase } from '../lib/supabase';

type Course = {
  id: number;
  title: string;
  price: number;
};

export default function CheckoutScreen() {
  const { courseId } = useLocalSearchParams();
  const [selectedMethod, setSelectedMethod] = useState('');
  const [proofUploaded, setProofUploaded] = useState(false);
  const [proofUrl, setProofUrl] = useState<string | null>(null);
  const [proofFileName, setProofFileName] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [course, setCourse] = useState<Course | null>(null);

  // Safely parse courseId — useLocalSearchParams can return string | string[]
  const parsedCourseId = Array.isArray(courseId)
    ? parseInt(courseId[0], 10)
    : courseId
      ? parseInt(courseId, 10)
      : NaN;

  useEffect(() => {
    const init = async () => {
      const { data: authData, error: authError } = await supabase.auth.getUser();
      if (authError || !authData?.user) {
        const msg = 'Sesi login tidak ditemukan. Silakan login kembali.';
        if (Platform.OS === 'web') alert(msg); else Alert.alert('Error', msg);
        return;
      }
      setUserId(authData.user.id);

      if (!isNaN(parsedCourseId)) {
        fetchCourse(parsedCourseId);
      } else {
        // Fallback: ambil course dari profile user jika login tanpa register ulang
        const { data: profile, error: profileError } = await supabase
          .from('profiles')
          .select('course_id')
          .eq('id', authData.user.id)
          .single();

        if (profileError) {
          const msg = `Gagal memuat profil: ${profileError.message}`;
          if (Platform.OS === 'web') alert(msg); else Alert.alert('Error', msg);
          return;
        }
        if (profile?.course_id) {
          fetchCourse(profile.course_id);
        }
      }
    };

    init();
  }, [parsedCourseId]);

  const fetchCourse = async (id: number) => {
    const { data, error } = await supabase.from('courses').select('*').eq('id', id).single();
    if (error) {
      const msg = `Gagal memuat data course: ${error.message}`;
      if (Platform.OS === 'web') alert(msg); else Alert.alert('Error', msg);
      return;
    }
    if (data) setCourse(data);
  };

  const paymentMethods = [
    { id: 'Bank Transfer', name: 'Transfer Bank (BCA, Mandiri, BNI)', icon: '🏦' },
    { id: 'DANA', name: 'DANA', icon: '📱' },
    { id: 'QRIS', name: 'QRIS', icon: '🔳' },
  ];

  const handlePickProof = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['image/*', 'application/pdf'],
        copyToCacheDirectory: true,
      });

      if (result.canceled || !result.assets || result.assets.length === 0) {
        return; // User cancelled
      }

      const file = result.assets[0];

      if (!userId) {
        const msg = 'Anda harus login terlebih dahulu.';
        if (Platform.OS === 'web') alert(msg); else Alert.alert('Error', msg);
        return;
      }

      setUploading(true);

      // Read the file and upload to Supabase Storage
      const fileExt = file.name.split('.').pop() || 'jpg';
      const fileName = `${userId}_${Date.now()}.${fileExt}`;
      const filePath = `payment-proofs/${fileName}`;

      // Fetch the file as blob
      const response = await fetch(file.uri);
      const blob = await response.blob();

      // Convert blob to ArrayBuffer for Supabase upload
      const arrayBuffer = await new Response(blob).arrayBuffer();

      const { error: uploadError } = await supabase.storage
        .from('documents')
        .upload(filePath, arrayBuffer, {
          contentType: file.mimeType || 'application/octet-stream',
          upsert: true,
        });

      if (uploadError) {
        const msg = `Gagal mengunggah bukti: ${uploadError.message}`;
        if (Platform.OS === 'web') alert(msg); else Alert.alert('Upload Gagal', msg);
        setUploading(false);
        return;
      }

      // Get the public URL
      const { data: urlData } = supabase.storage
        .from('documents')
        .getPublicUrl(filePath);

      setProofUrl(urlData.publicUrl);
      setProofFileName(file.name);
      setProofUploaded(true);
      setUploading(false);
    } catch (err: any) {
      const msg = `Terjadi kesalahan saat mengunggah: ${err.message || err}`;
      if (Platform.OS === 'web') alert(msg); else Alert.alert('Error', msg);
      setUploading(false);
    }
  };

  const handleConfirm = async () => {
    if (!userId || !course) {
      const msg = 'Anda harus login dan memiliki course untuk dibayar.';
      if (Platform.OS === 'web') alert(msg); else Alert.alert('Error', msg);
      return;
    }

    if (!proofUrl) {
      const msg = 'Silakan unggah bukti pembayaran terlebih dahulu.';
      if (Platform.OS === 'web') alert(msg); else Alert.alert('Error', msg);
      return;
    }

    setLoading(true);
    const methodObj = paymentMethods.find(m => m.id === selectedMethod);

    const { error } = await supabase.from('payments').insert([{
      user_id: userId,
      course_id: course.id,
      amount: course.price,
      payment_method: methodObj?.name || selectedMethod,
      proof_url: proofUrl,
      status: 'pending'
    }]);

    if (error) {
      if (Platform.OS === 'web') alert(`Gagal: ${error.message}`);
      else Alert.alert('Error', error.message);
    } else {
      setIsSubmitted(true);
    }
    setLoading(false);
  };

  const handleCancel = async () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      if (userId) {
        const { data: profile } = await supabase
          .from('profiles')
          .select('is_active')
          .eq('id', userId)
          .single();
        
        if (profile?.is_active) {
          router.replace('/dashboard');
          return;
        }
      }
      // If inactive or not logged in, log out to prevent layout guard traps and redirect to landing page
      await supabase.auth.signOut();
      router.replace('/');
    }
  };

  if (isSubmitted) {
    return (
      <View style={styles.container}>
        <View style={styles.successCard}>
          <Text style={styles.successIcon}>✅</Text>
          <Text style={styles.title}>Pembayaran Berhasil Dikirim!</Text>
          <Text style={styles.subtitle}>
            Bukti pembayaran Anda sedang diproses oleh admin. Anda dapat mengubah password sewaktu-waktu di pengaturan profil.
          </Text>
          <TouchableOpacity 
            style={styles.primaryBtn} 
            onPress={async () => {
              await supabase.auth.signOut(); // Log out untuk melepas guard trap
              router.replace('/');
            }}
          >
            <Text style={styles.primaryBtnText}>Kembali ke Beranda</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.scrollContainer}>
      <View style={styles.card}>
        <Text style={styles.title}>Bayar Course</Text>
        <Text style={styles.subtitle}>Selesaikan pembayaran Anda untuk mendapatkan akses ke seluruh materi selama 1 tahun.</Text>

        <View style={styles.orderSummary}>
          <Text style={styles.summaryTitle}>Ringkasan Pesanan</Text>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryItem} numberOfLines={2}>{course ? course.title : 'Akses Course LokA'} (1 Tahun)</Text>
            <Text style={styles.summaryPrice}>Rp {course ? course.price.toLocaleString('id-ID') : '...'}</Text>
          </View>
          <View style={styles.divider} />
          <View style={styles.summaryTotalCol}>
            <Text style={styles.summaryTotalText}>Total Pembayaran</Text>
            <Text style={styles.summaryTotalAmount}>Rp {course ? course.price.toLocaleString('id-ID') : '...'}</Text>
          </View>
        </View>

        <Text style={styles.sectionTitle}>Pilih Metode Pembayaran</Text>
        {paymentMethods.map(method => (
          <TouchableOpacity
            key={method.id}
            style={[styles.methodCard, selectedMethod === method.id && styles.methodCardActive]}
            onPress={() => setSelectedMethod(method.id)}
          >
            <Text style={styles.methodIcon}>{method.icon}</Text>
            <Text style={[styles.methodName, selectedMethod === method.id && styles.methodNameActive]}>
              {method.name}
            </Text>
          </TouchableOpacity>
        ))}

        {selectedMethod ? (
          <View style={styles.uploadSection}>
            <Text style={styles.sectionTitle}>Upload Bukti Pembayaran</Text>
            <Text style={styles.uploadDesc}>Silakan transfer ke rekening/nomor sesuai metode yang dipilih, lalu unggah bukti transfer di bawah ini.</Text>

            <TouchableOpacity
              style={[styles.uploadBtn, proofUploaded && styles.uploadBtnSuccess]}
              onPress={handlePickProof}
              disabled={uploading}
            >
              {uploading ? (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <ActivityIndicator color="#8B4513" size="small" />
                  <Text style={styles.uploadBtnText}>Mengunggah...</Text>
                </View>
              ) : (
                <Text style={[styles.uploadBtnText, proofUploaded && styles.uploadBtnTextSuccess]}>
                  {proofUploaded ? `✅ ${proofFileName || 'Bukti Berhasil Diunggah'}` : 'Pilih File Bukti Pembayaran'}
                </Text>
              )}
            </TouchableOpacity>
          </View>
        ) : null}

        <TouchableOpacity
          style={[styles.primaryBtn, (!selectedMethod || !proofUploaded || loading || uploading) && styles.primaryBtnDisabled]}
          disabled={!selectedMethod || !proofUploaded || loading || uploading}
          onPress={handleConfirm}
        >
          <Text style={styles.primaryBtnText}>{loading ? 'Memproses...' : 'Konfirmasi Pembayaran'}</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.cancelBtn} onPress={handleCancel}>
          <Text style={styles.cancelBtnText}>Batal</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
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
    paddingVertical: 40,
  },
  card: {
    width: '100%',
    maxWidth: 600,
    backgroundColor: '#FFF',
    padding: 30,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  successCard: {
    width: '100%',
    maxWidth: 500,
    backgroundColor: '#FFF',
    padding: 40,
    borderRadius: 12,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
    alignSelf: 'center',
    marginTop: 100,
  },
  successIcon: {
    fontSize: 60,
    marginBottom: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#2A1711',
    marginBottom: 8,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 15,
    color: '#555',
    marginBottom: 30,
    textAlign: 'center',
    lineHeight: 22,
  },
  orderSummary: {
    backgroundColor: '#FAFAFA',
    borderWidth: 1,
    borderColor: '#EFEFEF',
    borderRadius: 8,
    padding: 20,
    marginBottom: 30,
  },
  summaryTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 16,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  summaryItem: {
    fontSize: 15,
    color: '#555',
    flex: 1,
    marginRight: 16,
  },
  summaryPrice: {
    fontSize: 15,
    color: '#333',
    fontWeight: '600',
  },
  divider: {
    height: 1,
    backgroundColor: '#EFEFEF',
    marginVertical: 12,
  },
  summaryTotalCol: {
    flexDirection: 'column',
    alignItems: 'flex-start',
  },
  summaryTotalText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#666',
    marginBottom: 4,
  },
  summaryTotalAmount: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#8B4513',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 12,
  },
  methodCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderWidth: 1,
    borderColor: '#DDD',
    borderRadius: 8,
    marginBottom: 12,
    backgroundColor: '#FFF',
  },
  methodCardActive: {
    borderColor: '#8B4513',
    backgroundColor: '#FFF8F0',
  },
  methodIcon: {
    fontSize: 24,
    marginRight: 16,
  },
  methodName: {
    fontSize: 16,
    color: '#555',
    fontWeight: '500',
  },
  methodNameActive: {
    color: '#8B4513',
    fontWeight: 'bold',
  },
  uploadSection: {
    marginTop: 20,
    marginBottom: 30,
    padding: 20,
    backgroundColor: '#FAFAFA',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#EFEFEF',
  },
  uploadDesc: {
    fontSize: 14,
    color: '#666',
    marginBottom: 16,
    lineHeight: 20,
  },
  uploadBtn: {
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: '#8B4513',
    padding: 20,
    borderRadius: 8,
    alignItems: 'center',
    backgroundColor: '#FFF',
  },
  uploadBtnSuccess: {
    borderColor: '#4CAF50',
    backgroundColor: '#E8F5E9',
    borderStyle: 'solid',
  },
  uploadBtnText: {
    color: '#8B4513',
    fontWeight: '600',
    fontSize: 15,
  },
  uploadBtnTextSuccess: {
    color: '#4CAF50',
  },
  primaryBtn: {
    backgroundColor: '#8B4513',
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 12,
  },
  primaryBtnDisabled: {
    backgroundColor: '#CCC',
  },
  primaryBtnText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
  cancelBtn: {
    padding: 16,
    alignItems: 'center',
  },
  cancelBtnText: {
    color: '#555',
    fontSize: 15,
    fontWeight: '600',
  },
});
