import React, { useEffect, useState, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Image, useWindowDimensions, Platform, TextInput, Alert } from 'react-native';
import { router } from 'expo-router';
import { supabase } from '../lib/supabase';

export default function App() {
  const { width } = useWindowDimensions();
  const isLargeScreen = width >= 768;
  const [session, setSession] = useState<any>(null);
  const [courses, setCourses] = useState<any[]>([]);
  const scrollViewRef = useRef<ScrollView>(null);
  const [offsets, setOffsets] = useState({ home: 0, programs: 0, about: 0, contact: 0 });
  const [activeSection, setActiveSection] = useState<'home' | 'programs' | 'about' | 'contact'>('home');

  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactMessage, setContactMessage] = useState('');

  useEffect(() => {
    supabase.auth.getSession().then(({ data }: any) => {
      setSession(data?.session);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event: any, session: any) => {
      setSession(session);
    });

    // Fetch programs/courses
    supabase.from('courses').select('*').order('id').then(({ data }: any) => {
      if (data) setCourses(data);
    });

    return () => subscription.unsubscribe();
  }, []);

  const scrollToSection = (section: 'home' | 'programs' | 'about' | 'contact') => {
    const headerHeight = 80;
    const targetY = section === 'home' ? 0 : Math.max(0, offsets[section] - headerHeight);
    scrollViewRef.current?.scrollTo({
      y: targetY,
      animated: true
    });
    setActiveSection(section);
  };

  const handleScroll = (event: any) => {
    const yOffset = event.nativeEvent.contentOffset.y;
    const headerHeight = 80;
    const scrollPosition = yOffset + headerHeight + 100; // threshold to trigger early

    if (scrollPosition >= offsets.contact) {
      setActiveSection('contact');
    } else if (scrollPosition >= offsets.about) {
      setActiveSection('about');
    } else if (scrollPosition >= offsets.programs) {
      setActiveSection('programs');
    } else {
      setActiveSection('home');
    }
  };

  const handleContactSubmit = () => {
    if (!contactName || !contactEmail || !contactMessage) {
      if (Platform.OS === 'web') alert('Harap isi semua kolom pesan.');
      else Alert.alert('Error', 'Harap isi semua kolom pesan.');
      return;
    }
    const msg = `Terima kasih ${contactName}, pesan Anda telah terkirim! Tim kami akan menghubungi Anda segera.`;
    if (Platform.OS === 'web') alert(msg);
    else Alert.alert('Berhasil', msg);
    
    setContactName('');
    setContactEmail('');
    setContactMessage('');
  };

  // ===== MOBILE WELCOME SCREEN =====
  if (Platform.OS !== 'web') {
    return (
      <View style={mobileStyles.container}>
        {/* Background gradient effect */}
        <View style={mobileStyles.bgCircle1} />
        <View style={mobileStyles.bgCircle2} />

        <View style={mobileStyles.content}>
          {/* Logo */}
          <View style={mobileStyles.logoContainer}>
            <Image
              source={require('../../assets/images/splash-icon.png')}
              style={mobileStyles.logo}
              resizeMode="contain"
            />
          </View>

          {/* App Name */}
          <Text style={mobileStyles.appName}>LokA</Text>
          <Text style={mobileStyles.tagline}>
            Wujudkan Karir Internasional Anda
          </Text>
          <Text style={mobileStyles.description}>
            Program pelatihan profesional dan sertifikasi global untuk mempersiapkan Anda menghadapi dunia kerja internasional.
          </Text>
        </View>

        {/* Buttons */}
        <View style={mobileStyles.buttonContainer}>
          <TouchableOpacity
            style={mobileStyles.loginBtn}
            onPress={() => router.push('/login')}
          >
            <Text style={mobileStyles.loginBtnText}>Sign In</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={mobileStyles.registerBtn}
            onPress={() => router.push('/register')}
          >
            <Text style={mobileStyles.registerBtnText}>Sign Up</Text>
          </TouchableOpacity>

          <Text style={mobileStyles.footerText}>
            © 2024 LPK LokA Indonesia
          </Text>
        </View>
      </View>
    );
  }

  // ===== WEB LANDING PAGE =====
  return (
    <View style={styles.container}>
      {/* Floating Header */}
      <View style={[styles.header, isLargeScreen ? styles.headerLarge : styles.headerSmall]}>
        <TouchableOpacity onPress={() => scrollToSection('home')}><Text style={styles.logo}>LokA</Text></TouchableOpacity>
        
        {isLargeScreen && (
          <View style={styles.navLinks}>
            <TouchableOpacity onPress={() => scrollToSection('home')}>
              <Text style={[styles.navText, activeSection === 'home' && styles.navTextActive]}>Home</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => scrollToSection('programs')}>
              <Text style={[styles.navText, activeSection === 'programs' && styles.navTextActive]}>Programs</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => scrollToSection('about')}>
              <Text style={[styles.navText, activeSection === 'about' && styles.navTextActive]}>About</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => scrollToSection('contact')}>
              <Text style={[styles.navText, activeSection === 'contact' && styles.navTextActive]}>Contact</Text>
            </TouchableOpacity>
          </View>
        )}

        <View style={styles.authContainer}>
          {session ? (
            <TouchableOpacity style={styles.registerBtn} onPress={() => router.push('/dashboard')}>
              <Text style={styles.registerText}>Ke Dashboard</Text>
            </TouchableOpacity>
          ) : (
            <>
              <TouchableOpacity style={styles.loginBtn} onPress={() => router.push('/login')}>
                <Text style={styles.loginText}>Sign In</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.registerBtn} onPress={() => router.push('/register')}>
                <Text style={styles.registerText}>Sign Up</Text>
              </TouchableOpacity>
            </>
          )}
        </View>
      </View>

      <ScrollView 
        ref={scrollViewRef} 
        style={styles.scrollView} 
        contentContainerStyle={styles.contentContainer}
        onScroll={handleScroll}
        scrollEventThrottle={16}
      >

      {/* Hero Section */}
      <View 
        onLayout={(e) => {
          const y = e.nativeEvent.layout.y;
          setOffsets(prev => ({ ...prev, home: y }));
        }}
        style={[styles.hero, isLargeScreen ? styles.heroLarge : styles.heroSmall]}
      >
        <View style={styles.heroContent}>
          <View style={styles.badge}>
            <Text style={styles.badgeText}>Mulai Perjalanan Anda</Text>
          </View>
          
          <Text style={[styles.heroTitle, isLargeScreen ? styles.heroTitleLarge : styles.heroTitleSmall]}>
            Wujudkan Karir {'\n'}
            <Text style={styles.heroTitleHighlight}>Internasional</Text> Anda
          </Text>
          
          <Text style={styles.heroDescription}>
            Program pelatihan profesional dan sertifikasi global untuk mempersiapkan Anda menghadapi dunia kerja internasional. Bergabunglah dengan ribuan alumni sukses kami.
          </Text>
          
          <TouchableOpacity style={styles.ctaBtn} onPress={() => session ? router.push('/dashboard') : router.push('/register')}>
            <Text style={styles.ctaText}>Mulai Sekarang</Text>
          </TouchableOpacity>
        </View>

        <View style={[styles.heroImageContainer, isLargeScreen ? { marginLeft: 40 } : { marginTop: 40 }]}>
          <Image 
            source={{ uri: 'https://images.unsplash.com/photo-1524178232363-1fb2b075b655?q=80&w=2070&auto=format&fit=crop' }} 
            style={styles.heroImage} 
            resizeMode="cover"
          />
        </View>
      </View>

      {/* Programs Section */}
      <View 
        onLayout={(e) => {
          const y = e.nativeEvent.layout.y;
          setOffsets(prev => ({ ...prev, programs: y }));
        }}
        style={[styles.section, styles.sectionPrograms, isLargeScreen ? styles.sectionLarge : styles.sectionSmall]}
      >
        <Text style={styles.sectionBadge}>Program Unggulan</Text>
        <Text style={styles.sectionTitle}>Pilih Program Belajar Anda</Text>
        <Text style={styles.sectionSubtitle}>Kurikulum terstruktur yang dirancang oleh praktisi industri untuk kesiapan karir global Anda.</Text>
        
        <View style={[styles.programsGrid, isLargeScreen ? styles.programsGridLarge : styles.programsGridSmall]}>
          {courses.map((course) => (
            <View key={course.id} style={styles.programCard}>
              <View style={styles.programCardHeader}>
                <Text style={styles.programBadgeText}>Sertifikasi Resmi</Text>
              </View>
              <View style={styles.programCardBody}>
                <Text style={styles.programCardTitle}>{course.title}</Text>
                <Text style={styles.programCardPrice}>Rp {course.price.toLocaleString('id-ID')}</Text>
                <Text style={styles.programCardDesc}>
                  Materi komprehensif 10 modul terstruktur dengan ujian tes online pengacakan jawaban otomatis.
                </Text>
                <View style={styles.programDetailsList}>
                  <Text style={styles.programDetailItem}>⏱️ 10 Modul Pembelajaran</Text>
                  <Text style={styles.programDetailItem}>📝 Online Test (Minimum Lulus 90)</Text>
                  <Text style={styles.programDetailItem}>🎓 Sertifikat Kelulusan LPK</Text>
                  <Text style={styles.programDetailItem}>⚡ Lifetime Access</Text>
                </View>
                <TouchableOpacity 
                  style={styles.programCardBtn} 
                  onPress={() => router.push({ pathname: '/register', params: { courseId: course.id.toString() } })}
                >
                  <Text style={styles.programCardBtnText}>Daftar Sekarang</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))}
          {courses.length === 0 && (
            <View style={styles.programCard}>
              <View style={styles.programCardHeader}>
                <Text style={styles.programBadgeText}>Offline/Online</Text>
              </View>
              <View style={styles.programCardBody}>
                <Text style={styles.programCardTitle}>Digital Marketing Bootcamp</Text>
                <Text style={styles.programCardPrice}>Rp 750.000</Text>
                <Text style={styles.programCardDesc}>
                  Belajar dasar hingga ahli strategi pemasaran digital modern.
                </Text>
                <TouchableOpacity style={styles.programCardBtn} onPress={() => router.push('/register')}>
                  <Text style={styles.programCardBtnText}>Daftar Sekarang</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        </View>
      </View>

      {/* About Section */}
      <View 
        onLayout={(e) => {
          const y = e.nativeEvent.layout.y;
          setOffsets(prev => ({ ...prev, about: y }));
        }}
        style={[styles.section, styles.sectionAbout, isLargeScreen ? styles.sectionLarge : styles.sectionSmall]}
      >
        <Text style={styles.sectionBadge}>Tentang Kami</Text>
        <Text style={styles.sectionTitle}>Membangun Talenta Global Bersama LokA</Text>
        
        <View style={[styles.aboutContainer, isLargeScreen ? styles.aboutContainerLarge : styles.aboutContainerSmall]}>
          <View style={styles.aboutLeft}>
            <Text style={styles.aboutText}>
              LPK LokA Indonesia berkomitmen untuk mencetak profesional muda yang kompeten dan siap bersaing di pasar kerja internasional. Dengan memadukan teknologi pembelajaran modern, ujian komprehensif, dan kurikulum praktis yang relevan.
            </Text>
            <Text style={styles.aboutText}>
              Kami percaya bahwa pendidikan yang terjangkau dan berkualitas tinggi adalah kunci untuk mewujudkan masa depan karir yang cemerlang bagi setiap individu.
            </Text>
          </View>
          <View style={styles.aboutRight}>
            <View style={styles.advantageCard}>
              <Text style={styles.advantageIcon}>🎓</Text>
              <View>
                <Text style={styles.advantageTitle}>Kurikulum Terakreditasi</Text>
                <Text style={styles.advantageDesc}>Materi disusun oleh praktisi dan disesuaikan standar industri internasional.</Text>
              </View>
            </View>
            <View style={styles.advantageCard}>
              <Text style={styles.advantageIcon}>🛡️</Text>
              <View>
                <Text style={styles.advantageTitle}>Evaluasi Berkualitas</Text>
                <Text style={styles.advantageDesc}>Ujian online dengan standar kelulusan 90 untuk menjaga kualitas lulusan.</Text>
              </View>
            </View>
            <View style={styles.advantageCard}>
              <Text style={styles.advantageIcon}>💼</Text>
              <View>
                <Text style={styles.advantageTitle}>Penyaluran Kerja</Text>
                <Text style={styles.advantageDesc}>Akses langsung ke jaringan alumni dan perusahaan mitra.</Text>
              </View>
            </View>
          </View>
        </View>
      </View>

      {/* Contact Section */}
      <View 
        onLayout={(e) => {
          const y = e.nativeEvent.layout.y;
          setOffsets(prev => ({ ...prev, contact: y }));
        }}
        style={[styles.section, styles.sectionContact, isLargeScreen ? styles.sectionLarge : styles.sectionSmall]}
      >
        <Text style={styles.sectionBadge}>Hubungi Kami</Text>
        <Text style={styles.sectionTitle}>Kirim Pesan Kepada Kami</Text>
        
        <View style={[styles.contactContainer, isLargeScreen ? styles.contactContainerLarge : styles.contactContainerSmall]}>
          <View style={styles.contactInfoCol}>
            <Text style={styles.contactInfoTitle}>Informasi Kontak</Text>
            <Text style={styles.contactInfoDesc}>Punya pertanyaan seputar program kami? Jangan ragu untuk menghubungi tim admin kami.</Text>
            
            <View style={styles.contactItem}>
              <Text style={styles.contactIcon}>📍</Text>
              <Text style={styles.contactItemText}>Jl. Pahlawan No. 45, Jakarta Selatan, Indonesia</Text>
            </View>
            <View style={styles.contactItem}>
              <Text style={styles.contactIcon}>📞</Text>
              <Text style={styles.contactItemText}>+62 812-3456-7890</Text>
            </View>
            <View style={styles.contactItem}>
              <Text style={styles.contactIcon}>✉️</Text>
              <Text style={styles.contactItemText}>info@loka.or.id</Text>
            </View>
          </View>
          
          <View style={styles.contactFormCol}>
            <Text style={styles.formLabel}>Nama Lengkap</Text>
            <TextInput 
              style={styles.formInput} 
              placeholder="Masukkan nama Anda" 
              value={contactName}
              onChangeText={setContactName}
            />
            
            <Text style={styles.formLabel}>Email</Text>
            <TextInput 
              style={styles.formInput} 
              placeholder="Masukkan email Anda" 
              keyboardType="email-address"
              autoCapitalize="none"
              value={contactEmail}
              onChangeText={setContactEmail}
            />
            
            <Text style={styles.formLabel}>Pesan Anda</Text>
            <TextInput 
              style={[styles.formInput, styles.formTextArea]} 
              placeholder="Tuliskan pesan atau pertanyaan Anda di sini..." 
              multiline
              numberOfLines={4}
              value={contactMessage}
              onChangeText={setContactMessage}
            />
            
            <TouchableOpacity style={styles.formBtn} onPress={handleContactSubmit}>
              <Text style={styles.formBtnText}>Kirim Pesan</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>

      {/* Footer */}
      <View style={[styles.footer, isLargeScreen ? styles.footerLarge : styles.footerSmall]}>
        <View style={styles.footerLeft}>
          <Text style={styles.footerLogo}>LokA</Text>
          <Text style={styles.footerText}>© 2024 LPK LokA Indonesia.</Text>
          <Text style={styles.footerText}>Empowering Future</Text>
          <Text style={styles.footerText}>Professionals.</Text>
        </View>

        <View style={styles.footerRight}>
          <Text style={styles.footerTitle}>Tautan Cepat</Text>
          <TouchableOpacity onPress={() => scrollToSection('home')}><Text style={styles.footerLink}>Home</Text></TouchableOpacity>
          <TouchableOpacity onPress={() => scrollToSection('programs')}><Text style={styles.footerLink}>Programs</Text></TouchableOpacity>
          <TouchableOpacity onPress={() => scrollToSection('about')}><Text style={styles.footerLink}>About Us</Text></TouchableOpacity>
          <TouchableOpacity onPress={() => scrollToSection('contact')}><Text style={styles.footerLink}>Contact Us</Text></TouchableOpacity>
        </View>
      </View>
    </ScrollView>
  </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFF8F0', // Very light peach/pink background
  },
  scrollView: {
    flex: 1,
  },
  contentContainer: {
    flexGrow: 1,
  },
  header: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 16,
    backgroundColor: 'rgba(255, 248, 240, 0.95)', // Semi-transparent matching #FFF8F0
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(139, 69, 19, 0.1)',
    // Shadow for premium floating look
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 5,
  },
  headerLarge: {
    paddingHorizontal: 80,
  },
  headerSmall: {
    paddingHorizontal: 20,
  },
  logo: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#8B4513',
  },
  navLinks: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 30,
  },
  navText: {
    fontSize: 15,
    color: '#555',
    fontWeight: '600',
  },
  navTextActive: {
    color: '#8B4513',
    fontWeight: 'bold',
    borderBottomWidth: 2,
    borderBottomColor: '#8B4513',
    paddingBottom: 4,
  },
  authContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  loginBtn: {
    paddingVertical: 8,
    paddingHorizontal: 20,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#8B4513',
  },
  loginText: {
    color: '#8B4513',
    fontWeight: 'bold',
    fontSize: 14,
  },
  registerBtn: {
    paddingVertical: 8,
    paddingHorizontal: 20,
    borderRadius: 8,
    backgroundColor: '#8B4513',
  },
  registerText: {
    color: '#FFF',
    fontWeight: 'bold',
    fontSize: 14,
  },
  hero: {
    flex: 1,
    backgroundColor: '#FFF8F0',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  heroLarge: {
    flexDirection: 'row',
    paddingHorizontal: 80,
    paddingBottom: 60,
    paddingTop: 140, // offset for floating header
  },
  heroSmall: {
    flexDirection: 'column',
    paddingHorizontal: 20,
    paddingBottom: 40,
    paddingTop: 120, // offset for floating header
  },
  heroContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'flex-start',
  },
  badge: {
    backgroundColor: '#FCE8DB',
    paddingVertical: 6,
    paddingHorizontal: 16,
    borderRadius: 20,
    marginBottom: 24,
  },
  badgeText: {
    color: '#8B4513',
    fontSize: 12,
    fontWeight: 'bold',
  },
  heroTitle: {
    fontWeight: 'bold',
    color: '#2A1711',
    lineHeight: 56,
  },
  heroTitleLarge: {
    fontSize: 48,
  },
  heroTitleSmall: {
    fontSize: 36,
    lineHeight: 44,
  },
  heroTitleHighlight: {
    color: '#A0522D',
  },
  heroDescription: {
    fontSize: 16,
    color: '#555',
    lineHeight: 24,
    marginTop: 20,
    marginBottom: 30,
    maxWidth: 500,
  },
  ctaBtn: {
    backgroundColor: '#8B4513',
    paddingVertical: 14,
    paddingHorizontal: 32,
    borderRadius: 8,
  },
  ctaText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
  heroImageContainer: {
    flex: 1,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroImage: {
    width: '100%',
    height: 400,
    borderRadius: 12,
  },
  footer: {
    backgroundColor: '#FDE4D0',
  },
  footerLarge: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 80,
    paddingVertical: 60,
  },
  footerSmall: {
    flexDirection: 'column',
    paddingHorizontal: 20,
    paddingVertical: 40,
    gap: 40,
  },
  footerLeft: {
    flex: 1,
  },
  footerLogo: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#2A1711',
    marginBottom: 16,
  },
  footerText: {
    fontSize: 14,
    color: '#555',
    marginBottom: 4,
  },
  footerRight: {
    flex: 1,
    alignItems: Platform.OS === 'web' ? 'flex-start' : 'flex-start',
  },
  footerTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#2A1711',
    marginBottom: 16,
  },
  footerLink: {
    fontSize: 14,
    color: '#555',
    marginBottom: 10,
  },
  section: {
    paddingVertical: 60,
    backgroundColor: '#FFF8F0',
  },
  sectionPrograms: {
    backgroundColor: '#FFF',
  },
  sectionAbout: {
    backgroundColor: '#FFF8F0',
  },
  sectionContact: {
    backgroundColor: '#FFF',
  },
  sectionLarge: {
    paddingHorizontal: 80,
  },
  sectionSmall: {
    paddingHorizontal: 20,
  },
  sectionBadge: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#8B4513',
    backgroundColor: '#FCE8DB',
    paddingVertical: 4,
    paddingHorizontal: 12,
    borderRadius: 12,
    alignSelf: 'flex-start',
    marginBottom: 12,
    textTransform: 'uppercase',
  },
  sectionTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#2A1711',
    marginBottom: 12,
  },
  sectionSubtitle: {
    fontSize: 15,
    color: '#555',
    lineHeight: 22,
    marginBottom: 40,
    maxWidth: 600,
  },
  programsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 24,
  },
  programsGridLarge: {
    justifyContent: 'flex-start',
  },
  programsGridSmall: {
    flexDirection: 'column',
  },
  programCard: {
    backgroundColor: '#FFF8F0',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#FCE8DB',
    width: '100%',
    maxWidth: 350,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  programCardHeader: {
    backgroundColor: '#8B4513',
    paddingVertical: 8,
    paddingHorizontal: 16,
    alignItems: 'center',
  },
  programBadgeText: {
    color: '#FFF',
    fontWeight: 'bold',
    fontSize: 11,
    textTransform: 'uppercase',
  },
  programCardBody: {
    padding: 24,
  },
  programCardTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#2A1711',
    marginBottom: 8,
  },
  programCardPrice: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#8B4513',
    marginBottom: 16,
  },
  programCardDesc: {
    fontSize: 14,
    color: '#555',
    lineHeight: 20,
    marginBottom: 20,
  },
  programDetailsList: {
    gap: 8,
    marginBottom: 24,
  },
  programDetailItem: {
    fontSize: 13,
    color: '#666',
    fontWeight: '500',
  },
  programCardBtn: {
    backgroundColor: '#8B4513',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  programCardBtnText: {
    color: '#FFF',
    fontWeight: 'bold',
    fontSize: 14,
  },
  aboutContainer: {
    flexDirection: 'row',
    gap: 40,
    marginTop: 20,
  },
  aboutContainerLarge: {
    flexDirection: 'row',
  },
  aboutContainerSmall: {
    flexDirection: 'column',
  },
  aboutLeft: {
    flex: 1,
    justifyContent: 'center',
  },
  aboutText: {
    fontSize: 15,
    color: '#555',
    lineHeight: 24,
    marginBottom: 16,
  },
  aboutRight: {
    flex: 1,
    gap: 16,
  },
  advantageCard: {
    backgroundColor: '#FFF',
    borderWidth: 1,
    borderColor: '#EFEFEF',
    borderRadius: 12,
    padding: 20,
    flexDirection: 'row',
    gap: 16,
    alignItems: 'center',
  },
  advantageIcon: {
    fontSize: 28,
  },
  advantageTitle: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#2A1711',
    marginBottom: 4,
  },
  advantageDesc: {
    fontSize: 13,
    color: '#666',
    lineHeight: 18,
    maxWidth: 300,
  },
  contactContainer: {
    flexDirection: 'row',
    gap: 40,
    marginTop: 20,
  },
  contactContainerLarge: {
    flexDirection: 'row',
  },
  contactContainerSmall: {
    flexDirection: 'column',
  },
  contactInfoCol: {
    flex: 1,
    backgroundColor: '#FFF8F0',
    borderRadius: 12,
    padding: 30,
    borderWidth: 1,
    borderColor: '#FCE8DB',
  },
  contactInfoTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#2A1711',
    marginBottom: 12,
  },
  contactInfoDesc: {
    fontSize: 14,
    color: '#555',
    lineHeight: 20,
    marginBottom: 24,
  },
  contactItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    marginBottom: 16,
  },
  contactIcon: {
    fontSize: 20,
  },
  contactItemText: {
    fontSize: 14,
    color: '#555',
    fontWeight: '500',
    flex: 1,
  },
  contactFormCol: {
    flex: 1.2,
    gap: 16,
  },
  formLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginBottom: -8,
  },
  formInput: {
    borderWidth: 1,
    borderColor: '#DDD',
    borderRadius: 8,
    padding: 12,
    fontSize: 15,
    color: '#333',
    backgroundColor: '#FAFAFA',
  },
  formTextArea: {
    height: 100,
    textAlignVertical: 'top',
  },
  formBtn: {
    backgroundColor: '#8B4513',
    paddingVertical: 14,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 8,
  },
  formBtnText: {
    color: '#FFF',
    fontSize: 15,
    fontWeight: 'bold',
  }
});

// ===== MOBILE WELCOME SCREEN STYLES =====
const mobileStyles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1A0E0A',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 60,
    paddingHorizontal: 30,
    overflow: 'hidden',
  },
  bgCircle1: {
    position: 'absolute',
    top: -100,
    right: -80,
    width: 300,
    height: 300,
    borderRadius: 150,
    backgroundColor: 'rgba(139, 69, 19, 0.15)',
  },
  bgCircle2: {
    position: 'absolute',
    bottom: -60,
    left: -100,
    width: 250,
    height: 250,
    borderRadius: 125,
    backgroundColor: 'rgba(160, 82, 45, 0.1)',
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  logoContainer: {
    width: 120,
    height: 120,
    borderRadius: 30,
    backgroundColor: 'rgba(139, 69, 19, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 30,
    borderWidth: 1,
    borderColor: 'rgba(139, 69, 19, 0.3)',
  },
  logo: {
    width: 70,
    height: 70,
  },
  appName: {
    fontSize: 48,
    fontWeight: 'bold',
    color: '#FFF',
    letterSpacing: 2,
    marginBottom: 12,
  },
  tagline: {
    fontSize: 18,
    fontWeight: '600',
    color: '#C4956A',
    textAlign: 'center',
    marginBottom: 16,
  },
  description: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.5)',
    textAlign: 'center',
    lineHeight: 22,
    maxWidth: 320,
  },
  buttonContainer: {
    width: '100%',
    alignItems: 'center',
    gap: 14,
  },
  loginBtn: {
    width: '100%',
    backgroundColor: '#8B4513',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    shadowColor: '#8B4513',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  loginBtnText: {
    color: '#FFF',
    fontSize: 17,
    fontWeight: 'bold',
    letterSpacing: 0.5,
  },
  registerBtn: {
    width: '100%',
    backgroundColor: 'transparent',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: 'rgba(139, 69, 19, 0.5)',
  },
  registerBtnText: {
    color: '#C4956A',
    fontSize: 17,
    fontWeight: '600',
    letterSpacing: 0.5,
  },
  footerText: {
    color: 'rgba(255, 255, 255, 0.25)',
    fontSize: 12,
    marginTop: 16,
  },
});
