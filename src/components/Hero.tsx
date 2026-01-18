'use client';
import { motion } from 'framer-motion';
import { Volume2, VolumeX, Menu, X, User, Moon, Sun, MessageCircle, Phone } from 'lucide-react';
import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useTheme } from '@/components/ThemeProvider';
import novaLogo from '@/assets/nova-logo.png';
import heroVideo from '@/assets/hero-video.mp4'; // 

export function Hero() {
  const { theme, setTheme } = useTheme();
  const [isMuted, setIsMuted] = useState(true);
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [user, setUser] = useState<any>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const navigate = useNavigate();

  // Auth state listener
  useEffect(() => {
    const {
      data: {
        subscription
      }
    } = supabase.auth.onAuthStateChange((event, session) => {
      setUser(session?.user ?? null);
    });
    supabase.auth.getSession().then(({
      data: {
        session
      }
    }) => {
      setUser(session?.user ?? null);
    });
    return () => subscription.unsubscribe();
  }, []);

  // Scroll detection
  useEffect(() => {
    const handleScroll = () => {
      const scrollTop = window.scrollY;
      setIsScrolled(scrollTop > 50); // Show background after 50px scroll
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Ensure video is muted immediately on load to prevent any audio
  useEffect(() => {
    if (videoRef.current) {
      console.log('Video element found, setting up...');
      videoRef.current.volume = 0;
      videoRef.current.muted = true;
      videoRef.current.defaultMuted = true;

      // Add event listeners for debugging
      videoRef.current.addEventListener('loadstart', () => console.log('Video: loadstart'));
      videoRef.current.addEventListener('loadedmetadata', () => console.log('Video: loadedmetadata'));
      videoRef.current.addEventListener('canplay', () => console.log('Video: canplay'));
      videoRef.current.addEventListener('playing', () => console.log('Video: playing'));
      videoRef.current.addEventListener('error', e => console.error('Video error:', e));

      // Force mute on play
      videoRef.current.addEventListener('play', () => {
        if (videoRef.current) {
          console.log('Video play event fired');
          videoRef.current.muted = isMuted;
          videoRef.current.volume = isMuted ? 0 : 0.7;
        }
      });

      // Try to play the video
      const playPromise = videoRef.current.play();
      if (playPromise !== undefined) {
        playPromise.then(() => console.log('Video autoplay successful')).catch(error => console.error('Video autoplay failed:', error));
      }
    }
  }, []);

  // Update video mute state when isMuted changes
  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.muted = isMuted;
      videoRef.current.volume = isMuted ? 0 : 0.7;
    }
  }, [isMuted]);

  // Handle body scroll lock when mobile menu is open
  useEffect(() => {
    if (isMobileMenuOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }

    // Cleanup on unmount
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isMobileMenuOpen]);

  // Close mobile menu on scroll
  useEffect(() => {
    const handleScroll = () => {
      if (isMobileMenuOpen) {
        setIsMobileMenuOpen(false);
      }
    };
    if (isMobileMenuOpen) {
      window.addEventListener('scroll', handleScroll);
    }
    return () => {
      window.removeEventListener('scroll', handleScroll);
    };
  }, [isMobileMenuOpen]);
  return <div className="relative h-screen w-full overflow-hidden bg-black">
      {/* MASSIVE VIDEO - Takes up 95% of space */}
      <video ref={videoRef} className="absolute inset-0 w-full h-full object-cover scale-100" autoPlay muted loop playsInline>
        <source src={heroVideo} type="video/mp4" />

        Your browser does not support the video tag.
      </video>

      {/* Full-Width Navbar */}
      <motion.nav initial={{
      opacity: 0,
      y: -30
    }} animate={{
      opacity: 20,
      y: 0
    }} transition={{ 
      duration: 0.5,
      delay: 0.3,
    }} className="fixed top-0 left-0 right-0 w-full z-[110]">
        <div className={`w-full px-6 sm:px-8 lg:px-12 py-4 transition-all duration-300 ease-out ${isScrolled ? 'bg-black/80 backdrop-blur-xl border-b border-white/10' : 'bg-transparent'}`}>
          <div className="flex items-center justify-between">
            {/* Logo */}
            <motion.div whileHover={{
            scale: 1.05
          }} className="flex items-center cursor-pointer" onClick={() => {
            window.scrollTo({
              top: 0,
              behavior: 'smooth'
            });
          }}>
              <img src={novaLogo} alt="Nova Film Industry" className="h-14 w-auto" />
            </motion.div>

            {/* Navigation Menu */}
            <div className="hidden md:flex items-center space-x-8">
              <a href="#portfolio" className="text-white hover:text-white/80 font-medium gentle-animation hover:scale-105">
                Work
              </a>
              <a href="#about" className="text-white hover:text-white/80 font-medium gentle-animation hover:scale-105">
                Process
              </a>
              <a href="#services" className="text-white hover:text-white/80 font-medium gentle-animation hover:scale-105">
                Capabilities
              </a>
              <a href="#team" className="text-white hover:text-white/80 font-medium gentle-animation hover:scale-105">
                Team
              </a>
              <a href="#contact" className="text-white hover:text-white/80 font-medium gentle-animation hover:scale-105">
                Contact
              </a>
            </div>

            {/* Right Side - Book a Call + Login/Register + Chatbot */}
            <div className="flex items-center space-x-3 relative">
              {/* Book a Call - Left side */}
              <motion.button whileHover={{
              scale: 1.05
            }} whileTap={{
              scale: 0.95
            }} onClick={() => {
              const contactSection = document.getElementById('contact');
              contactSection?.scrollIntoView({
                behavior: 'smooth'
              });
            }} className="hidden sm:flex items-center gap-2 bg-red-600 backdrop-blur-sm text-white font-semibold px-5 py-2.5 rounded-md hover:bg-red-700 gentle-animation cursor-pointer">
                <Phone className="w-4 h-4" />
                <span>Book a Call</span>
              </motion.button>
              
              {/* Login/Register/Dashboard Buttons */}
              {user ? <motion.button whileHover={{
              scale: 1.05
            }} whileTap={{
              scale: 0.95
            }} onClick={() => navigate('/dashboard')} className="hidden sm:flex items-center gap-2 glass-effect text-white font-medium px-4 py-2.5 rounded-md hover:bg-white/20 gentle-animation cursor-pointer">
                  <User className="w-4 h-4" />
                  <span>Dashboard</span>
                </motion.button> : <>
                  <motion.button whileHover={{
                scale: 1.05
              }} whileTap={{
                scale: 0.95
              }} onClick={() => navigate('/auth')} className="hidden sm:flex items-center gap-2 glass-effect text-white font-medium px-4 py-2.5 rounded-md hover:bg-white/20 gentle-animation cursor-pointer">
                    <User className="w-4 h-4" />
                    <span>Login</span>
                  </motion.button>
                  <motion.button whileHover={{
                scale: 1.05
              }} whileTap={{
                scale: 0.95
              }} onClick={() => navigate('/auth')} className="hidden sm:flex items-center gap-2 bg-white/10 backdrop-blur-sm text-white font-medium px-4 py-2.5 rounded-md hover:bg-white/20 gentle-animation cursor-pointer border border-white/20">
                    <span>Register</span>
                  </motion.button>
                </>}

              {/* Theme Toggle */}
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
                className="hidden sm:flex items-center justify-center glass-effect text-white p-2.5 rounded-md hover:bg-white/20 gentle-animation cursor-pointer"
              >
                {theme === 'dark' ? (
                  <Sun className="w-5 h-5" />
                ) : (
                  <Moon className="w-5 h-5" />
                )}
              </motion.button>


              {/* Mobile Hamburger Menu Button */}
              <button onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)} className="md:hidden glass-effect p-3 rounded-full text-white hover:bg-white/20 active:bg-white/30 gentle-animation cursor-pointer z-[120] relative">
                {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          </div>
        </div>
      </motion.nav>

      {/* Mobile Menu Overlay */}
      {isMobileMenuOpen && <motion.div initial={{
      opacity: 0
    }} animate={{
      opacity: 1
    }} exit={{
      opacity: 0
    }} transition={{
      duration: 0.3
    }} className="md:hidden fixed inset-0 bg-black/50 backdrop-blur-md z-[80] cursor-pointer" onClick={() => setIsMobileMenuOpen(false)} />}

      {/* Mobile Menu Panel */}
      <motion.div initial={{
      x: '100%'
    }} animate={{
      x: isMobileMenuOpen ? '0%' : '100%'
    }} transition={{
      type: 'spring',
      damping: 25,
      stiffness: 200
    }} className="md:hidden fixed top-0 right-0 h-full w-72 max-w-[85vw] bg-black/90 backdrop-blur-xl border-l border-white/10 z-[90] mobile-menu-panel pointer-events-auto" onClick={e => e.stopPropagation()}>
        <div className="flex flex-col h-full">
          {/* Close Button at the top */}
          <div className="flex justify-end p-4">
            <button onClick={() => setIsMobileMenuOpen(false)} className="glass-effect p-3 rounded-full text-white hover:bg-white/20 active:bg-white/30 gentle-animation cursor-pointer">
              <X className="w-5 h-5" />
            </button>
          </div>
          
          <div className="flex flex-col px-6 pb-6 h-full">
            {/* Mobile Navigation Links */}
            <div className="flex flex-col space-y-4 text-white">
              <a href="#portfolio" className="mobile-menu-link px-4 py-3 hover:text-white/80 hover:bg-white/10 rounded-lg gentle-animation font-medium text-lg active:bg-white/20" onClick={() => setIsMobileMenuOpen(false)}>
                Work
              </a>
              <a href="#about" className="mobile-menu-link px-4 py-3 hover:text-white/80 hover:bg-white/10 rounded-lg gentle-animation font-medium text-lg active:bg-white/20" onClick={() => setIsMobileMenuOpen(false)}>
                Process
              </a>
              <a href="#services" className="mobile-menu-link px-4 py-3 hover:text-white/80 hover:bg-white/10 rounded-lg gentle-animation font-medium text-lg active:bg-white/20" onClick={() => setIsMobileMenuOpen(false)}>
                Capabilities
              </a>
              <a href="#team" className="mobile-menu-link px-4 py-3 hover:text-white/80 hover:bg-white/10 rounded-lg gentle-animation font-medium text-lg active:bg-white/20" onClick={() => setIsMobileMenuOpen(false)}>
                Team
              </a>
              <a href="#contact" className="mobile-menu-link px-4 py-3 hover:text-white/80 hover:bg-white/10 rounded-lg gentle-animation font-medium text-lg active:bg-white/20" onClick={() => setIsMobileMenuOpen(false)}>
                Contact
              </a>
            </div>

            {/* Mobile Login/Dashboard/Register Buttons */}
            {user ? <motion.button whileHover={{
            scale: 1.05
          }} whileTap={{
            scale: 0.95
          }} onClick={() => {
            navigate('/dashboard');
            setIsMobileMenuOpen(false);
          }} className="flex items-center justify-center gap-2 glass-effect text-white font-medium px-6 py-3 rounded-lg hover:bg-white/20 active:bg-white/30 gentle-animation mt-6 cursor-pointer">
                <User className="w-5 h-5" />
                <span>Dashboard</span>
              </motion.button> : <>
                <motion.button whileHover={{
              scale: 1.05
            }} whileTap={{
              scale: 0.95
            }} onClick={() => {
              navigate('/auth');
              setIsMobileMenuOpen(false);
            }} className="flex items-center justify-center gap-2 glass-effect text-white font-medium px-6 py-3 rounded-lg hover:bg-white/20 active:bg-white/30 gentle-animation mt-6 cursor-pointer">
                  <User className="w-5 h-5" />
                  <span>Login</span>
                </motion.button>
                <motion.button whileHover={{
              scale: 1.05
            }} whileTap={{
              scale: 0.95
            }} onClick={() => {
              navigate('/auth');
              setIsMobileMenuOpen(false);
            }} className="flex items-center justify-center gap-2 bg-red-600 text-white font-medium px-6 py-3 rounded-lg hover:bg-red-700 active:bg-red-800 gentle-animation mt-3 cursor-pointer">
                  <span>Register</span>
                </motion.button>
              </>}

            {/* Mobile CTA Button */}
            <motion.button whileHover={{
            scale: 1.05
          }} whileTap={{
            scale: 0.95
          }} onClick={() => {
            const contactSection = document.getElementById('contact');
            contactSection?.scrollIntoView({
              behavior: 'smooth'
            });
            setIsMobileMenuOpen(false);
          }} className="bg-red-600 text-white font-semibold px-6 py-3 rounded-lg hover:bg-red-700 active:bg-red-800 gentle-animation mt-4 cursor-pointer">
              Book a Call
            </motion.button>
          </div>
        </div>
      </motion.div>



      {/* Big Studio Title - Lower Left */}
      <motion.div initial={{
      opacity: 0,
      x: -100
    }} animate={{
      opacity: 1,
      x: 0
    }} transition={{
      duration: 1,
      delay: 1.5
    }} className="absolute bottom-12 left-6 sm:left-8 lg:left-12 z-40">
        <div className="max-w-2xl">
          <h1 className="text-3xl sm:text-4xl lg:text-5xl xl:text-6xl font-black leading-tight text-white">
            <span className="block">
          </span>
            <span className="block">
          </span>
            <span className="block">
          </span>
          </h1>
        </div>
      </motion.div>


    </div>;
}