
import { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Separator } from '@/components/ui/separator';
import { trpc } from '@/utils/trpc';
import type { Property, Agent, User, Client, PropertySearchInput } from '../../server/src/schema';
import { AdminDashboard } from '@/components/AdminDashboard';
import { PropertyView } from '@/components/PropertyView';
import { ClientPortal } from '@/components/ClientPortal';
import { LoginForm } from '@/components/LoginForm';
import { Home, Search, Users, Shield, MapPin, Building, Phone, Mail, Star, ChevronRight, Menu, X } from 'lucide-react';

type ViewMode = 'home' | 'admin' | 'client' | 'property' | 'about' | 'help' | 'login';

function App() {
  const [viewMode, setViewMode] = useState<ViewMode>('home');
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [currentClient, setCurrentClient] = useState<Client | null>(null);
  const [selectedPropertyId, setSelectedPropertyId] = useState<number | null>(null);
  const [properties, setProperties] = useState<Property[]>([]);
  const [agents, setAgents] = useState<Agent[]>([]);
  const [searchFilters, setSearchFilters] = useState({
    location: '',
    min_price: '',
    max_price: '',
    bedrooms: '',
    bathrooms: '',
    unit_type: ''
  });
  const [isLoading, setIsLoading] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Load initial data
  const loadProperties = useCallback(async () => {
    try {
      const result = await trpc.getProperties.query();
      setProperties(result);
    } catch (error) {
      console.error('Failed to load properties:', error);
    }
  }, []);

  const loadAgents = useCallback(async () => {
    try {
      const result = await trpc.getAgents.query();
      setAgents(result);
    } catch (error) {
      console.error('Failed to load agents:', error);
    }
  }, []);

  useEffect(() => {
    loadProperties();
    loadAgents();
  }, [loadProperties, loadAgents]);

  const handleLogin = async (user: User) => {
    setCurrentUser(user);
    if (user.role === 'admin') {
      setViewMode('admin');
    } else if (user.role === 'client') {
      try {
        const client = await trpc.getClientByUserId.query(user.id);
        setCurrentClient(client);
        setViewMode('client');
      } catch (error) {
        console.error('Failed to load client data:', error);
      }
    }
  };

  const handleLogout = () => {
    setCurrentUser(null);
    setCurrentClient(null);
    setViewMode('home');
  };

  const handlePropertySearch = async () => {
    setIsLoading(true);
    try {
      const filters: PropertySearchInput = {};
      if (searchFilters.location) filters.location = searchFilters.location;
      if (searchFilters.min_price) filters.min_price = parseFloat(searchFilters.min_price);
      if (searchFilters.max_price) filters.max_price = parseFloat(searchFilters.max_price);
      if (searchFilters.bedrooms) filters.bedrooms = parseInt(searchFilters.bedrooms);
      if (searchFilters.bathrooms) filters.bathrooms = parseInt(searchFilters.bathrooms);
      if (searchFilters.unit_type) filters.unit_type = searchFilters.unit_type;

      const result = await trpc.searchProperties.query(filters);
      setProperties(result);
    } catch (error) {
      console.error('Failed to search properties:', error);
    } finally {
      setIsLoading(false);
    }
  };

  // Navigation component
  const Navigation = () => (
    <nav className="bg-gradient-to-r from-slate-900 to-slate-800 backdrop-blur-md border-b border-slate-700/50 sticky top-0 z-50">
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center space-x-2">
            <Building className="h-8 w-8 text-blue-400" />
            <span className="text-xl font-bold text-white">HomeTech Reservations</span>
          </div>
          
          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center space-x-6">
            <button
              onClick={() => setViewMode('home')}
              className={`px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                viewMode === 'home' ? 'text-blue-400 bg-slate-800' : 'text-gray-300 hover:text-white'
              }`}
            >
              <Home className="inline h-4 w-4 mr-1" />
              Home
            </button>
            <button
              onClick={() => setViewMode('about')}
              className={`px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                viewMode === 'about' ? 'text-blue-400 bg-slate-800' : 'text-gray-300 hover:text-white'
              }`}
            >
              About
            </button>
            <button
              onClick={() => setViewMode('help')}
              className={`px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                viewMode === 'help' ? 'text-blue-400 bg-slate-800' : 'text-gray-300 hover:text-white'
              }`}
            >
              Help
            </button>
            
            {currentUser ? (
              <div className="flex items-center space-x-4">
                <span className="text-sm text-gray-300">Welcome, {currentUser.full_name}</span>
                {currentUser.role === 'admin' && (
                  <button
                    onClick={() => setViewMode('admin')}
                    className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
                  >
                    <Shield className="inline h-4 w-4 mr-1" />
                    Admin Dashboard
                  </button>
                )}
                {currentUser.role === 'client' && (
                  <button
                    onClick={() => setViewMode('client')}
                    className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 transition-colors"
                  >
                    <Users className="inline h-4 w-4 mr-1" />
                    My Portal
                  </button>
                )}
                <Button onClick={handleLogout} variant="outline" size="sm">
                  Logout
                </Button>
              </div>
            ) : (
              <Button
                onClick={() => setViewMode('login')}
                className="bg-blue-600 hover:bg-blue-700 text-white"
              >
                Login
              </Button>
            )}
          </div>

          {/* Mobile menu button */}
          <div className="md:hidden">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="text-gray-300 hover:text-white"
            >
              {mobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
        </div>

        {/* Mobile Navigation */}
        {mobileMenuOpen && (
          <div className="md:hidden pb-4">
            <div className="flex flex-col space-y-2">
              <button
                onClick={() => { setViewMode('home'); setMobileMenuOpen(false); }}
                className="text-left px-3 py-2 text-gray-300 hover:text-white"
              >
                Home
              </button>
              <button
                onClick={() => { setViewMode('about'); setMobileMenuOpen(false); }}
                className="text-left px-3 py-2 text-gray-300 hover:text-white"
              >
                About
              </button>
              <button
                onClick={() => { setViewMode('help'); setMobileMenuOpen(false); }}
                className="text-left px-3 py-2 text-gray-300 hover:text-white"
              >
                Help
              </button>
              {currentUser ? (
                <div className="px-3 py-2 space-y-2">
                  <p className="text-sm text-gray-300">{currentUser.full_name}</p>
                  {currentUser.role === 'admin' && (
                    <Button
                      onClick={() => { setViewMode('admin'); setMobileMenuOpen(false); }}
                      className="w-full"
                    >
                      Admin Dashboard
                    </Button>
                  )}
                  {currentUser.role === 'client' && (
                    <Button
                      onClick={() => { setViewMode('client'); setMobileMenuOpen(false); }}
                      className="w-full"
                    >
                      My Portal
                    </Button>
                  )}
                  <Button onClick={handleLogout} variant="outline" className="w-full">
                    Logout
                  </Button>
                </div>
              ) : (
                <Button
                  onClick={() => { setViewMode('login'); setMobileMenuOpen(false); }}
                  className="mx-3 my-2"
                >
                  Login
                </Button>
              )}
            </div>
          </div>
        )}
      </div>
    </nav>
  );

  // Render different views based on viewMode
  if (viewMode === 'admin' && currentUser?.role === 'admin') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
        <Navigation />
        <AdminDashboard user={currentUser} />
      </div>
    );
  }

  if (viewMode === 'client' && currentUser?.role === 'client' && currentClient) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
        <Navigation />
        <ClientPortal user={currentUser} client={currentClient} />
      </div>
    );
  }

  if (viewMode === 'property' && selectedPropertyId) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
        <Navigation />
        <PropertyView 
          propertyId={selectedPropertyId} 
          onBack={() => setViewMode('home')}
          currentUser={currentUser}
          currentClient={currentClient}
        />
      </div>
    );
  }

  if (viewMode === 'login') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
        <Navigation />
        <div className="container mx-auto px-4 py-20">
          <LoginForm onLogin={handleLogin} onBack={() => setViewMode('home')} />
        </div>
      </div>
    );
  }

  if (viewMode === 'about') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
        <Navigation />
        <div className="container mx-auto px-4 py-20">
          <div className="max-w-4xl mx-auto">
            <h1 className="text-4xl font-bold text-white mb-8 text-center">About HomeTech Reservations</h1>
            <div className="grid md:grid-cols-2 gap-8">
              <Card className="bg-slate-800/50 border-slate-700">
                <CardHeader>
                  <CardTitle className="text-blue-400">Our Mission</CardTitle>
                </CardHeader>
                <CardContent className="text-gray-300">
                  <p>We revolutionize the housing reservation experience with cutting-edge technology, making property booking seamless and transparent for everyone.</p>
                </CardContent>
              </Card>
              <Card className="bg-slate-800/50 border-slate-700">
                <CardHeader>
                  <CardTitle className="text-blue-400">Why Choose Us</CardTitle>
                </CardHeader>
                <CardContent className="text-gray-300">
                  <ul className="space-y-2">
                    <li>• Real-time availability updates</li>
                    <li>• Trusted agents and verified properties</li>
                    <li>• Flexible booking and cancellation</li>
                    <li>• Secure payment processing</li>
                  </ul>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (viewMode === 'help') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
        <Navigation />
        <div className="container mx-auto px-4 py-20">
          <div className="max-w-4xl mx-auto">
            <h1 className="text-4xl font-bold text-white mb-8 text-center">Help & Support</h1>
            <div className="space-y-6">
              <Card className="bg-slate-800/50 border-slate-700">
                <CardHeader>
                  <CardTitle className="text-blue-400">How to Make a Reservation</CardTitle>
                </CardHeader>
                <CardContent className="text-gray-300">
                  <ol className="space-y-2">
                    <li>1. Browse available properties on our homepage</li>
                    <li>2. Select a property to view detailed information</li>
                    <li>3. Choose an available unit and click "Reserve"</li>
                    <li>4. Fill in your personal information and select date/time</li>
                    <li>5. Confirm your reservation</li>
                  </ol>
                </CardContent>
              </Card>
              
              <Card className="bg-slate-800/50 border-slate-700">
                <CardHeader>
                  <CardTitle className="text-blue-400">Contact Support</CardTitle>
                </CardHeader>
                <CardContent className="text-gray-300">
                  <div className="space-y-2">
                    <p><Phone className="inline h-4 w-4 mr-2" />+62 21 1234 5678</p>
                    <p><Mail className="inline h-4 w-4 mr-2" />support@hometech.id</p>
                    <p>Operating hours: Monday - Friday, 9:00 - 17:00 WIB</p>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Default home view
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
      <Navigation />
      
      {/* Hero Section */}
      <section className="relative h-screen flex items-center justify-center overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-r from-black/50 to-transparent z-10"></div>
        <div 
          className="absolute inset-0 bg-cover bg-center transform scale-105 transition-transform duration-10000 ease-out"
          style={{
            backgroundImage: 'url("https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?ixlib=rb-4.0.3&auto=format&fit=crop&w=2075&q=80")'
          }}
        ></div>
        
        <div className="relative z-20 text-center text-white px-4">
          <h1 className="text-5xl md:text-7xl font-bold mb-6 animate-fade-in">
            Find Your
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-purple-400"> Dream Home</span>
          </h1>
          <p className="text-xl md:text-2xl mb-8 opacity-90">
            Experience the future of housing reservations with our smart booking system
          </p>
          
          {/* Search Form */}
          <Card className="max-w-4xl mx-auto bg-slate-800/80 backdrop-blur-md border-slate-700">
            <CardContent className="p-6">
              <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-4">
                <Input
                  placeholder="Location"
                  value={searchFilters.location}
                  onChange={(e) => setSearchFilters(prev => ({ ...prev, location: e.target.value }))}
                  className="bg-slate-700 border-slate-600 text-white placeholder-gray-400"
                />
                <Input
                  type="number"
                  placeholder="Min Price"
                  value={searchFilters.min_price}
                  onChange={(e) => setSearchFilters(prev => ({ ...prev, min_price: e.target.value }))}
                  className="bg-slate-700 border-slate-600 text-white placeholder-gray-400"
                />
                <Input
                  type="number"
                  placeholder="Max Price"
                  value={searchFilters.max_price}
                  onChange={(e) => setSearchFilters(prev => ({ ...prev, max_price: e.target.value }))}
                  className="bg-slate-700 border-slate-600 text-white placeholder-gray-400"
                />
                <Input
                  type="number"
                  placeholder="Bedrooms"
                  value={searchFilters.bedrooms}
                  onChange={(e) => setSearchFilters(prev => ({ ...prev, bedrooms: e.target.value }))}
                  className="bg-slate-700 border-slate-600 text-white placeholder-gray-400"
                />
                <Input
                  type="number"
                  placeholder="Bathrooms"
                  value={searchFilters.bathrooms}
                  onChange={(e) => setSearchFilters(prev => ({ ...prev, bathrooms: e.target.value }))}
                  className="bg-slate-700 border-slate-600 text-white placeholder-gray-400"
                />
                <Button 
                  onClick={handlePropertySearch}
                  disabled={isLoading}
                  className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700"
                >
                  <Search className="h-4 w-4 mr-2" />
                  {isLoading ? 'Searching...' : 'Search'}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Properties Section */}
      <section className="py-20 px-4">
        <div className="container mx-auto">
          <h2 className="text-4xl font-bold text-center text-white mb-12">
            Featured Properties
          </h2>
          
          {properties.length === 0 ? (
            <div className="text-center text-gray-400 py-20">
              <Building className="h-16 w-16 mx-auto mb-4 opacity-50" />
              <p className="text-xl">No properties available at the moment</p>
              <p className="text-sm">Please check back later or contact support</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {properties.map((property) => (
                <Card 
                  key={property.id} 
                  className="bg-slate-800/50 border-slate-700 hover:bg-slate-800/70 transition-all duration-300 hover:transform hover:scale-105 cursor-pointer group"
                  onClick={() => {
                    setSelectedPropertyId(property.id);
                    setViewMode('property');
                  }}
                >
                  <div className="relative overflow-hidden">
                    <img
                      src={property.image_url || "https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&q=80"}
                      alt={property.name}
                      className="w-full h-48 object-cover group-hover:scale-110 transition-transform duration-500"
                    />
                    <div className="absolute top-4 right-4">
                      <Badge variant="secondary" className="bg-blue-600 text-white">
                        Available
                      </Badge>
                    </div>
                  </div>
                  
                  <CardHeader>
                    <CardTitle className="text-white text-xl">{property.name}</CardTitle>
                    <div className="flex items-center text-gray-400 text-sm">
                      <MapPin className="h-4 w-4 mr-1" />
                      {property.location}
                    </div>
                  </CardHeader>
                  
                  <CardContent>
                    <p className="text-gray-400 mb-4 line-clamp-2">
                      {property.description || 'Modern residential complex with premium facilities'}
                    </p>
                    
                    {property.facilities && (
                      <div className="mb-4">
                        <p className="text-sm text-gray-500 mb-2">Facilities:</p>
                        <p className="text-sm text-gray-400">{property.facilities}</p>
                      </div>
                    )}
                    
                    <div className="flex items-center justify-between">
                      <div className="text-sm text-gray-500">
                        Developer: {property.developer || 'Premium Developer'}
                      </div>
                      <ChevronRight className="h-5 w-5 text-blue-400 group-hover:translate-x-1 transition-transform" />
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Agents Section */}
      <section className="py-20 px-4 bg-slate-800/30">
        <div className="container mx-auto">
          <h2 className="text-4xl font-bold text-center text-white mb-12">
            Our Professional Agents
          </h2>
          
          {agents.length === 0 ? (
            <div className="text-center text-gray-400 py-12">
              <Users className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>No agents available at the moment</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {agents.slice(0, 8).map((agent) => (
                <Card key={agent.id} className="bg-slate-800/50 border-slate-700 text-center">
                  <CardContent className="p-6">
                    <Avatar className="h-20 w-20 mx-auto mb-4">
                      <AvatarImage src={agent.profile_image || undefined} />
                      <AvatarFallback className="bg-blue-600 text-white text-lg">
                        {agent.agent_code.slice(0, 2)}
                      </AvatarFallback>
                    </Avatar>
                    <h3 className="text-white font-semibold mb-1">Agent {agent.agent_code}</h3>
                    <p className="text-gray-400 text-sm mb-3">{agent.bio || 'Professional property consultant'}</p>
                    <div className="flex justify-center items-center space-x-1 text-yellow-400">
                      {[...Array(5)].map((_, i) => (
                        <Star key={i} className="h-4 w-4 fill-current" />
                      ))}
                    </div>
                    <Badge 
                      variant={agent.is_active ? "default" : "secondary"}
                      className={agent.is_active ? "bg-green-600 mt-2" : "bg-gray-600 mt-2"}
                    >
                      {agent.is_active ? 'Available' : 'Busy'}
                    </Badge>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-20 px-4">
        <div className="container mx-auto">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
            <div>
              <div className="text-4xl font-bold text-blue-400 mb-2">{properties.length}+</div>
              <div className="text-gray-400">Properties</div>
            </div>
            <div>
              <div className="text-4xl font-bold text-green-400 mb-2">{agents.filter(a => a.is_active).length}+</div>
              <div className="text-gray-400">Active Agents</div>
            </div>
            <div>
              <div className="text-4xl font-bold text-purple-400 mb-2">1000+</div>
              <div className="text-gray-400">Happy Clients</div>
            </div>
            <div>
              <div className="text-4xl font-bold text-orange-400 mb-2">5000+</div>
              <div className="text-gray-400">Units Sold</div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-slate-900 py-12 px-4 border-t border-slate-700">
        <div className="container mx-auto">
          <div className="grid md:grid-cols-4 gap-8">
            <div>
              <div className="flex items-center space-x-2 mb-4">
                <Building className="h-6 w-6 text-blue-400" />
                <span className="text-lg font-bold text-white">HomeTech</span>
              </div>
              <p className="text-gray-400 text-sm">
                Revolutionary housing reservation system powered by modern technology.
              </p>
            </div>
            <div>
              <h4 className="text-white font-semibold mb-4">Quick Links</h4>
              <div className="space-y-2 text-sm">
                <button 
                  onClick={() => setViewMode('home')}
                  className="block text-gray-400 hover:text-white transition-colors"
                >
                  Home
                </button>
                <button 
                  onClick={() => setViewMode('about')}
                  className="block text-gray-400 hover:text-white transition-colors"
                >
                  About
                </button>
                <button 
                  onClick={() => setViewMode('help')}
                  className="block text-gray-400 hover:text-white transition-colors"
                >
                  Help
                </button>
              </div>
            </div>
            <div>
              <h4 className="text-white font-semibold mb-4">Contact</h4>
              <div className="space-y-2 text-sm text-gray-400">
                <p><Phone className="inline h-4 w-4 mr-2" />+62 21 1234 5678</p>
                <p><Mail className="inline h-4 w-4 mr-2" />info@hometech.id</p>
                <p><MapPin className="inline h-4 w-4 mr-2" />Jakarta, Indonesia</p>
              </div>
            </div>
            <div>
              <h4 className="text-white font-semibold mb-4">Follow Us</h4>
              <div className="flex space-x-4">
                <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center cursor-pointer hover:bg-blue-700 transition-colors">
                  <span className="text-white text-xs font-bold">f</span>
                </div>
                <div className="w-8 h-8 bg-blue-400 rounded-full flex items-center justify-center cursor-pointer hover:bg-blue-500 transition-colors">
                  <span className="text-white text-xs font-bold">t</span>
                </div>
                <div className="w-8 h-8 bg-pink-600 rounded-full flex items-center justify-center cursor-pointer hover:bg-pink-700 transition-colors">
                  <span className="text-white text-xs font-bold">i</span>
                </div>
              </div>
            </div>
          </div>
          <Separator className="my-8 bg-slate-700" />
          <div className="text-center text-gray-400 text-sm">
            <p>&copy; 2024 HomeTech Reservations. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default App;
