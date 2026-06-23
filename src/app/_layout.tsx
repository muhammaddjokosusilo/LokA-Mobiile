import { useEffect, useState } from 'react';
import { Stack, useRouter, useSegments } from 'expo-router';
import { supabase } from '../lib/supabase';
import { View, ActivityIndicator, StyleSheet, Image, Platform, Alert } from 'react-native';

export default function RootLayout() {
  const [isLoading, setIsLoading] = useState(true);
  const [session, setSession] = useState<any>(null);
  const [userRole, setUserRole] = useState<string | null>(null);
  const [isActive, setIsActive] = useState<boolean>(false);
  const segments = useSegments() as string[];
  const router = useRouter();

  useEffect(() => {
    // Listen for auth state changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (_event: any, session: any) => {
      if (session?.user) {
        const { data: profile } = await supabase
          .from('profiles')
          .select('role, is_active')
          .eq('id', session.user.id)
          .single();
        
        setUserRole(profile?.role || 'user');
        setIsActive(profile?.is_active || false);
        setSession(session);
      } else {
        setUserRole(null);
        setIsActive(false);
        setSession(null);
      }

      setIsLoading(false);
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (isLoading) return;

    // Do not run routing check if we have a session but profile info is not loaded yet
    if (session && userRole === null) return;

    const inAuthGroup = segments[0] === 'login' || segments[0] === 'register' || segments[0] === 'checkout';
    const inDashboard = segments[0] === 'dashboard';
    const inAdmin = segments[0] === 'admin';
    const isLanding = segments.length === 0 || segments[0] === undefined;

    if (!session) {
      // Not logged in — only allow landing, login, register
      if (inDashboard || inAdmin) {
        router.replace('/login');
      }
    } else {
      // Logged in — redirect away from landing/login/register
      if (isLanding || segments[0] === 'login' || segments[0] === 'register') {
        if (userRole === 'admin') {
          if (Platform.OS !== 'web') {
            Alert.alert('Akses Ditolak', 'Panel Admin hanya dapat diakses melalui website (Desktop/Laptop).');
            supabase.auth.signOut();
          } else {
            router.replace('/admin');
          }
        } else if (!isActive) {
          router.replace('/checkout');
        } else if (isActive) {
          router.replace('/dashboard');
        }
      }
      
      // Prevent non-admin from accessing admin routes
      if (inAdmin && userRole !== 'admin') {
        router.replace('/dashboard');
      }

      // Prevent non-active users from accessing dashboard
      if (inDashboard && !isActive && userRole !== 'admin') {
        router.replace('/checkout');
      }
    }
  }, [session, segments, isLoading, userRole, isActive]);

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <Image source={require('../../assets/images/splash-icon.png')} style={styles.splashImage} />
        <ActivityIndicator size="large" color="#FFF" style={{ marginTop: 20 }} />
      </View>
    );
  }

  return <Stack screenOptions={{ headerShown: false }} />;
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#208AEF',
  },
  splashImage: {
    width: 150,
    height: 150,
    resizeMode: 'contain',
  },
});
