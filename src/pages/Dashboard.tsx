import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { authApi, User } from '@/services/api'
import { 
  Sidebar, 
  SidebarContent, 
  SidebarGroup, 
  SidebarGroupContent, 
  SidebarGroupLabel, 
  SidebarMenu, 
  SidebarMenuButton, 
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
  useSidebar
} from '@/components/ui/sidebar'
import { 
  Film, 
  User as UserIcon, 
  Briefcase, 
  Moon, 
  Sun, 
  MessageCircle, 
  LogOut,
  Menu
} from 'lucide-react'
import { useTheme } from '@/components/ThemeProvider'
import { toast } from 'sonner'
import ProfileSection from '@/components/dashboard/ProfileSection'
import ChatSection from '@/components/dashboard/ChatSection'
import AIChatbot from '@/components/dashboard/AIChatbot'
import ReelsSection from '@/components/dashboard/ReelsSection'
import JobsSection from '@/components/dashboard/JobsSection'

type DashboardSection = 'reels' | 'profile' | 'jobs' | 'messages'

function DashboardSidebar({ 
  activeSection, 
  setActiveSection,
  onLogout 
}: { 
  activeSection: DashboardSection
  setActiveSection: (section: DashboardSection) => void
  onLogout: () => void
}) {
  const { theme, setTheme } = useTheme()
  const { state } = useSidebar()
  const isCollapsed = state === 'collapsed'

  const menuItems = [
    { id: 'reels' as const, title: 'Reels', icon: Film },
    { id: 'profile' as const, title: 'Profile', icon: UserIcon },
    { id: 'jobs' as const, title: 'Jobs', icon: Briefcase },
    { id: 'messages' as const, title: 'Messages', icon: MessageCircle },
  ]

  return (
    <Sidebar className="border-r border-border">
      <SidebarContent className="bg-card">
        <div className="p-4 border-b border-border">
          <h1 className="font-bagel text-xl text-foreground">MOJJU</h1>
        </div>

        <SidebarGroup>
          <SidebarGroupLabel className="text-muted-foreground">Menu</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {menuItems.map((item) => (
                <SidebarMenuItem key={item.id}>
                  <SidebarMenuButton 
                    onClick={() => setActiveSection(item.id)}
                    isActive={activeSection === item.id}
                    className="w-full"
                  >
                    <item.icon className="w-5 h-5" />
                    {!isCollapsed && <span>{item.title}</span>}
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup className="mt-auto">
          <SidebarGroupLabel className="text-muted-foreground">Settings</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton 
                  onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
                  className="w-full"
                >
                  {theme === 'dark' ? (
                    <Sun className="w-5 h-5" />
                  ) : (
                    <Moon className="w-5 h-5" />
                  )}
                  {!isCollapsed && <span>{theme === 'dark' ? 'Light Mode' : 'Dark Mode'}</span>}
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton 
                  onClick={onLogout}
                  className="w-full text-destructive hover:text-destructive"
                >
                  <LogOut className="w-5 h-5" />
                  {!isCollapsed && <span>Logout</span>}
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
  )
}

function DashboardContent({ activeSection, user }: { activeSection: DashboardSection, user: User }) {
  const renderContent = () => {
    switch (activeSection) {
      case 'reels':
        return <ReelsSection userId={user.id} />
      case 'profile':
        return <ProfileSection user={user} />
      case 'jobs':
        return <JobsSection userId={user.id} />
      case 'messages':
        return <ChatSection userId={user.id} />
      default:
        return null
    }
  }

  return (
    <main className="flex-1 p-6 bg-background overflow-auto">
      <div className="flex gap-6">
        <div className="flex-1 max-w-4xl">
          {renderContent()}
        </div>
        {/* AI Chatbot on right side */}
        <div className="w-80 hidden lg:block">
          <AIChatbot />
        </div>
      </div>
    </main>
  )
}

export default function Dashboard() {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const [activeSection, setActiveSection] = useState<DashboardSection>('reels')
  const navigate = useNavigate()

  useEffect(() => {
    const currentUser = authApi.getCurrentUser()
    if (!currentUser || !authApi.isAuthenticated()) {
      navigate('/auth')
    } else {
      setUser(currentUser)
    }
    setLoading(false)
  }, [navigate])

  const handleLogout = () => {
    authApi.logout()
    toast.success('Logged out successfully')
    navigate('/')
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-pulse text-foreground">Loading...</div>
      </div>
    )
  }

  if (!user) return null

  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full">
        <DashboardSidebar 
          activeSection={activeSection} 
          setActiveSection={setActiveSection}
          onLogout={handleLogout}
        />
        <div className="flex-1 flex flex-col">
          <header className="h-14 border-b border-border bg-card flex items-center px-4">
            <SidebarTrigger className="mr-4">
              <Menu className="w-5 h-5" />
            </SidebarTrigger>
            <h2 className="text-lg font-semibold text-foreground capitalize">{activeSection}</h2>
          </header>
          <DashboardContent activeSection={activeSection} user={user} />
        </div>
      </div>
    </SidebarProvider>
  )
}
