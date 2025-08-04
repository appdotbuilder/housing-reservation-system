
import { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { trpc } from '@/utils/trpc';
import type { User, DashboardStats, Property, Agent, Client, Reservation, Booking, CreatePropertyInput } from '../../../server/src/schema';
import { 
  Building, Users, Calendar, DollarSign, TrendingUp, CheckCircle, Clock, 
  XCircle, AlertCircle, Plus, Edit, Trash2, Eye, Home, UserCheck, MapPin,
  CreditCard, FileText, Settings
} from  'lucide-react';

interface AdminDashboardProps {
  user: User;
}

export function AdminDashboard({ user }: AdminDashboardProps) {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [properties, setProperties] = useState<Property[]>([]);
  const [agents, setAgents] = useState<Agent[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const [activeTab, setActiveTab] = useState('overview');

  // Form states
  const [propertyForm, setPropertyForm] = useState<CreatePropertyInput>({
    name: '',
    description: null,
    location: '',
    developer: null,
    image_url: null,
    facilities: null,
    is_active: true
  });

  // Load data functions
  const loadDashboardStats = useCallback(async () => {
    try {
      const result = await trpc.getDashboardStats.query();
      setStats(result);
    } catch (error) {
      console.error('Failed to load dashboard stats:', error);
    }
  }, []);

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

  const loadClients = useCallback(async () => {
    try {
      const result = await trpc.getClients.query();
      setClients(result);
    } catch (error) {
      console.error('Failed to load clients:', error);
    }
  }, []);

  const loadBookings = useCallback(async () => {
    try {
      const result = await trpc.getBookings.query();
      setBookings(result);
    } catch (error) {
      console.error('Failed to load bookings:', error);
    }
  }, []);

  const loadReservations = useCallback(async () => {
    try {
      const result = await trpc.getReservations.query();
      setReservations(result);
    } catch (error) {
      console.error('Failed to load reservations:', error);
    }
  }, []);

  useEffect(() => {
    loadDashboardStats();
    loadProperties();
    loadAgents();
    loadClients();
    loadBookings();
    loadReservations();
  }, [loadDashboardStats, loadProperties, loadAgents, loadClients, loadBookings, loadReservations]);

  // Booking management functions
  const handleBookingStatusUpdate = async (bookingId: number, status: 'confirmed' | 'cancelled' | 'kpr_process' | 'successful', adminNotes?: string, cancellationReason?: string) => {
    setIsLoading(true);
    try {
      if (status === 'confirmed') {
        await trpc.approveBooking.mutate({ id: bookingId, adminNotes });
      } else if (status === 'cancelled') {
        await trpc.cancelBooking.mutate({ id: bookingId, reason: cancellationReason || 'Cancelled by admin' });
      } else if (status === 'kpr_process') {
        await trpc.setBookingKprProcess.mutate({ id: bookingId, adminNotes });
      } else if (status === 'successful') {
        await trpc.setBookingSuccessful.mutate({ id: bookingId, adminNotes });
      }
      
      await loadBookings();
      await loadDashboardStats();
      setSelectedBooking(null);
    } catch (error) {
      console.error('Failed to update booking status:', error);
    } finally {
      setIsLoading(false);
    }
  };

  // Create property
  const handleCreateProperty = async () => {
    setIsLoading(true);
    try {
      await trpc.createProperty.mutate(propertyForm);
      await loadProperties();
      await loadDashboardStats();
      setPropertyForm({
        name: '',
        description: null,
        location: '',
        developer: null,
        image_url: null,
        facilities: null,
        is_active: true
      });
    } catch (error) {
      console.error('Failed to create property:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0
    }).format(price);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return 'bg-yellow-500';
      case 'confirmed': return 'bg-green-500';
      case 'cancelled': return 'bg-red-500';
      case 'kpr_process': return 'bg-blue-500';
      case 'successful': return 'bg-purple-500';
      case 'available': return 'bg-green-500';
      case 'reserved': return 'bg-yellow-500';
      case 'booked': return 'bg-blue-500';
      case 'sold': return 'bg-purple-500';
      default: return 'bg-gray-500';
    }
  };

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white">Admin Dashboard</h1>
          <p className="text-gray-400">Welcome back, {user.full_name}</p>
        </div>
        <div className="flex items-center space-x-2">
          <Settings className="h-5 w-5 text-gray-400" />
          <span className="text-gray-400">System Status: Online</span>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-6 bg-slate-800 border-slate-700">
          <TabsTrigger value="overview" className="data-[state=active]:bg-blue-600">
            <Home className="h-4 w-4 mr-2" />
            Overview
          </TabsTrigger>
          <TabsTrigger value="properties" className="data-[state=active]:bg-blue-600">
            <Building className="h-4 w-4 mr-2" />
            Properties
          </TabsTrigger>
          <TabsTrigger value="agents" className="data-[state=active]:bg-blue-600">
            <UserCheck className="h-4 w-4 mr-2" />
            Agents
          </TabsTrigger>
          <TabsTrigger value="clients" className="data-[state=active]:bg-blue-600">
            <Users className="h-4 w-4 mr-2" />
            Clients
          </TabsTrigger>
          <TabsTrigger value="reservations" className="data-[state=active]:bg-blue-600">
            <Calendar className="h-4 w-4 mr-2" />
            Reservations
          </TabsTrigger>
          <TabsTrigger value="bookings" className="data-[state=active]:bg-blue-600">
            <CreditCard className="h-4 w-4 mr-2" />
            Bookings
          </TabsTrigger>
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview" className="space-y-6">
          {stats && (
            <>
              {/* Stats Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <Card className="bg-gradient-to-r from-blue-600 to-blue-700 border-blue-500">
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium text-blue-100">Total Properties</CardTitle>
                    <Building className="h-4 w-4 text-blue-200" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold text-white">{stats.total_properties}</div>
                    <p className="text-xs text-blue-200">Active developments</p>
                  </CardContent>
                </Card>

                <Card className="bg-gradient-to-r from-green-600 to-green-700 border-green-500">
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium text-green-100">Available Units</CardTitle>
                    <Home className="h-4 w-4 text-green-200" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold text-white">{stats.available_units}</div>
                    <p className="text-xs text-green-200">Ready for booking</p>
                  </CardContent>
                </Card>

                <Card className="bg-gradient-to-r from-yellow-600 to-yellow-700 border-yellow-500">
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium text-yellow-100">Pending Bookings</CardTitle>
                    <Clock className="h-4 w-4 text-yellow-200" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold text-white">{stats.pending_bookings}</div>
                    <p className="text-xs text-yellow-200">Awaiting approval</p>
                  </CardContent>
                </Card>

                <Card className="bg-gradient-to-r from-purple-600 to-purple-700 border-purple-500">
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium text-purple-100">Total Revenue</CardTitle>
                    <DollarSign className="h-4 w-4 text-purple-200" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold text-white">{stats.successful_bookings}</div>
                    <p className="text-xs text-purple-200">Successful sales</p>
                  </CardContent>
                </Card>
              </div>

              {/* Unit Status Overview */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <Card className="bg-slate-800/50 border-slate-700">
                  <CardHeader>
                    <CardTitle className="text-white">Unit Status Distribution</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-2">
                          <div className="w-4 h-4 bg-green-500 rounded"></div>
                          <span className="text-gray-300">Available</span>
                        </div>
                        <span className="text-white font-semibold">{stats.available_units}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-2">
                          <div className="w-4 h-4 bg-yellow-500 rounded"></div>
                          <span className="text-gray-300">Reserved</span>
                        </div>
                        <span className="text-white font-semibold">{stats.reserved_units}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-2">
                          <div className="w-4 h-4 bg-blue-500 rounded"></div>
                          <span className="text-gray-300">Booked</span>
                        </div>
                        <span className="text-white font-semibold">{stats.booked_units}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-2">
                          <div className="w-4 h-4 bg-purple-500 rounded"></div>
                          <span className="text-gray-300">Sold</span>
                        </div>
                        <span className="text-white font-semibold">{stats.sold_units}</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card className="bg-slate-800/50 border-slate-700">
                  <CardHeader>
                    <CardTitle className="text-white">Booking Status Overview</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-2">
                          <Clock className="h-4 w-4 text-yellow-500" />
                          <span className="text-gray-300">Pending</span>
                        </div>
                        <span className="text-white font-semibold">{stats.pending_bookings}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-2">
                          <FileText className="h-4 w-4 text-blue-500" />
                          <span className="text-gray-300">KPR Process</span>
                        </div>
                        <span className="text-white font-semibold">{stats.kpr_process_bookings}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-2">
                          <CheckCircle className="h-4 w-4 text-green-500" />
                          <span className="text-gray-300">Successful</span>
                        </div>
                        <span className="text-white font-semibold">{stats.successful_bookings}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-2">
                          <Users className="h-4 w-4 text-purple-500" />
                          <span className="text-gray-300">Total Clients</span>
                        </div>
                        <span className="text-white font-semibold">{stats.total_clients}</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </>
          )}
        </TabsContent>

        {/* Properties Tab */}
        <TabsContent value="properties" className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold text-white">Property Management</h2>
            <Dialog>
              <DialogTrigger asChild>
                <Button className="bg-blue-600 hover:bg-blue-700">
                  <Plus className="h-4 w-4 mr-2" />
                  Add Property
                </Button>
              </DialogTrigger>
              <DialogContent className="bg-slate-800 border-slate-700 text-white">
                <DialogHeader>
                  <DialogTitle>Create New Property</DialogTitle>
                </DialogHeader>
                <div className="space-y-4">
                  <Input
                    placeholder="Property Name"
                    value={propertyForm.name}
                    onChange={(e) => setPropertyForm(prev => ({ ...prev, name: e.target.value }))}
                    className="bg-slate-700 border-slate-600"
                  />
                  <Input
                    placeholder="Location"
                    value={propertyForm.location}
                    onChange={(e) => setPropertyForm(prev => ({ ...prev, location: e.target.value }))}
                    className="bg-slate-700 border-slate-600"
                  />
                  <Input
                    placeholder="Developer"
                    value={propertyForm.developer || ''}
                    onChange={(e) => setPropertyForm(prev => ({ ...prev, developer: e.target.value || null }))}
                    className="bg-slate-700 border-slate-600"
                  />
                  <Input
                    placeholder="Image URL"
                    value={propertyForm.image_url || ''}
                    onChange={(e) => setPropertyForm(prev => ({ ...prev, image_url: e.target.value || null }))}
                    className="bg-slate-700 border-slate-600"
                  />
                  <Textarea
                    placeholder="Description"
                    value={propertyForm.description || ''}
                    onChange={(e) => setPropertyForm(prev => ({ ...prev, description: e.target.value || null }))}
                    className="bg-slate-700 border-slate-600"
                  />
                  <Textarea
                    placeholder="Facilities"
                    value={propertyForm.facilities || ''}
                    onChange={(e) => setPropertyForm(prev => ({ ...prev, facilities: e.target.value || null }))}
                    className="bg-slate-700 border-slate-600"
                  />
                  <Button onClick={handleCreateProperty} disabled={isLoading} className="w-full">
                    {isLoading ? 'Creating...' : 'Create Property'}
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>

          <Card className="bg-slate-800/50 border-slate-700">
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="border-slate-700">
                    <TableHead className="text-gray-300">Name</TableHead>
                    <TableHead className="text-gray-300">Location</TableHead>
                    <TableHead className="text-gray-300">Developer</TableHead>
                    <TableHead className="text-gray-300">Status</TableHead>
                    <TableHead className="text-gray-300">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {properties.map((property) => (
                    <TableRow key={property.id} className="border-slate-700">
                      <TableCell className="text-white font-medium">{property.name}</TableCell>
                      <TableCell className="text-gray-300">
                        <div className="flex items-center">
                          <MapPin className="h-4 w-4 mr-1" />
                          {property.location}
                        </div>
                      </TableCell>
                      <TableCell className="text-gray-300">{property.developer || 'N/A'}</TableCell>
                      <TableCell>
                        <Badge variant={property.is_active ? "default" : "secondary"}>
                          {property.is_active ? 'Active' : 'Inactive'}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex space-x-2">
                          <Button size="sm" variant="outline">
                            <Eye className="h-4 w-4" />
                          </Button>
                          <Button size="sm" variant="outline">
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button size="sm" variant="outline" className="text-red-400 hover:text-red-300">
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Bookings Tab */}
        <TabsContent value="bookings" className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold text-white">Booking Management</h2>
            <div className="flex items-center space-x-2">
              <Badge variant="secondary" className="bg-yellow-600">
                {bookings.filter(b => b.status === 'pending').length} Pending
              </Badge>
              <Badge variant="secondary" className="bg-blue-600">
                {bookings.filter(b => b.status === 'kpr_process').length} KPR Process
              </Badge>
            </div>
          </div>

          <Card className="bg-slate-800/50 border-slate-700">
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="border-slate-700">
                    <TableHead className="text-gray-300">Booking ID</TableHead>
                    <TableHead className="text-gray-300">Client</TableHead>
                    <TableHead className="text-gray-300">Unit</TableHead>
                    <TableHead className="text-gray-300">Payment Method</TableHead>
                    <TableHead className="text-gray-300">Total Price</TableHead>
                    <TableHead className="text-gray-300">Status</TableHead>
                    <TableHead className="text-gray-300">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {bookings.map((booking) => (
                    <TableRow key={booking.id} className="border-slate-700">
                      <TableCell className="text-white font-medium">#{booking.id}</TableCell>
                      <TableCell className="text-gray-300">Client #{booking.client_id}</TableCell>
                      <TableCell className="text-gray-300">Unit #{booking.unit_id}</TableCell>
                      <TableCell className="text-gray-300 capitalize">{booking.payment_method}</TableCell>
                      <TableCell className="text-gray-300">{formatPrice(booking.total_price)}</TableCell>
                      <TableCell>
                        <Badge className={getStatusColor(booking.status)}>
                          {booking.status.replace('_', ' ').toUpperCase()}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex space-x-2">
                          <Dialog>
                            <DialogTrigger asChild>
                              <Button 
                                size="sm" 
                                variant="outline"
                                onClick={() => setSelectedBooking(booking)}
                              >
                                <Eye className="h-4 w-4" />
                              </Button>
                            </DialogTrigger>
                            <DialogContent className="bg-slate-800 border-slate-700 text-white max-w-2xl">
                              <DialogHeader>
                                <DialogTitle>Booking Details #{booking.id}</DialogTitle>
                              </DialogHeader>
                              {selectedBooking && (
                                <div className="space-y-6">
                                  <div className="grid grid-cols-2 gap-4">
                                    <div>
                                      <label className="text-sm text-gray-400">Client ID</label>
                                      <p className="text-white">{selectedBooking.client_id}</p>
                                    </div>
                                    <div>
                                      <label className="text-sm text-gray-400">Unit ID</label>
                                      <p className="text-white">{selectedBooking.unit_id}</p>
                                    </div>
                                    <div>
                                      <label className="text-sm text-gray-400">Payment Method</label>
                                      <p className="text-white capitalize">{selectedBooking.payment_method}</p>
                                    </div>
                                    <div>
                                      <label className="text-sm text-gray-400">Booking Fee</label>
                                      <p className="text-white">{formatPrice(selectedBooking.booking_fee)}</p>
                                    </div>
                                    <div>
                                      <label className="text-sm text-gray-400">Total Price</label>
                                      <p className="text-white">{formatPrice(selectedBooking.total_price)}</p>
                                    </div>
                                    <div>
                                      <label className="text-sm text-gray-400">Status</label>
                                      <Badge className={getStatusColor(selectedBooking.status)}>
                                        {selectedBooking.status.replace('_', ' ').toUpperCase()}
                                      </Badge>
                                    </div>
                                  </div>

                                  {selectedBooking.status === 'pending' && (
                                    <div className="flex space-x-2">
                                      <Button
                                        onClick={() => handleBookingStatusUpdate(selectedBooking.id, 'confirmed', 'Approved by admin')}
                                        disabled={isLoading}
                                        className="bg-green-600 hover:bg-green-700"
                                      >
                                        <CheckCircle className="h-4 w-4 mr-2" />
                                        Approve
                                      </Button>
                                      <Button
                                        onClick={() => handleBookingStatusUpdate(selectedBooking.id, 'cancelled', undefined, 'Rejected by admin')}
                                        disabled={isLoading}
                                        className="bg-red-600 hover:bg-red-700"
                                      >
                                        <XCircle className="h-4 w-4 mr-2" />
                                        Reject
                                      </Button>
                                    </div>
                                  )}

                                  {selectedBooking.status === 'confirmed' && (
                                    <div className="flex space-x-2">
                                      <Button
                                        onClick={() => handleBookingStatusUpdate(selectedBooking.id, 'kpr_process', 'KPR process initiated')}
                                        disabled={isLoading}
                                        className="bg-blue-600 hover:bg-blue-700"
                                      >
                                        <FileText className="h-4 w-4 mr-2" />
                                        Start KPR Process
                                      </Button>
                                    </div>
                                  )}

                                  {selectedBooking.status === 'kpr_process' && (
                                    <div className="flex space-x-2">
                                      <Button
                                        onClick={() => handleBookingStatusUpdate(selectedBooking.id, 'successful', 'Sale completed successfully')}
                                        disabled={isLoading}
                                        className="bg-purple-600 hover:bg-purple-700"
                                      >
                                        <TrendingUp className="h-4 w-4 mr-2" />
                                        Mark as Successful
                                      </Button>
                                    </div>
                                  )}

                                  {selectedBooking.admin_notes && (
                                    <div>
                                      <label className="text-sm text-gray-400">Admin Notes</label>
                                      <p className="text-white bg-slate-700 p-3 rounded">{selectedBooking.admin_notes}</p>
                                    </div>
                                  )}

                                  {selectedBooking.cancellation_reason && (
                                    <Alert>
                                      <AlertCircle className="h-4 w-4" />
                                      <AlertDescription>
                                        Cancellation Reason: {selectedBooking.cancellation_reason}
                                      </AlertDescription>
                                    </Alert>
                                  )}
                                </div>
                              )}
                            </DialogContent>
                          </Dialog>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Agents Tab */}
        <TabsContent value="agents" className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold text-white">Agent Management</h2>
            <Button className="bg-blue-600 hover:bg-blue-700">
              <Plus className="h-4 w-4 mr-2" />
              Add Agent
            </Button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {agents.map((agent) => (
              <Card key={agent.id} className="bg-slate-800/50 border-slate-700">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-white">Agent {agent.agent_code}</CardTitle>
                    <Badge variant={agent.is_active ? "default" : "secondary"}>
                      {agent.is_active ? 'Active' : 'Inactive'}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <p className="text-gray-300 text-sm">{agent.bio || 'No bio available'}</p>
                    <div className="flex justify-between items-center text-sm">
                      <span className="text-gray-400">User ID:</span>
                      <span className="text-white">{agent.user_id}</span>
                    </div>
                    <div className="flex justify-between items-center text-sm">
                      <span className="text-gray-400">Joined:</span>
                      <span className="text-white">{agent.created_at.toLocaleDateString()}</span>
                    </div>
                    <div className="flex space-x-2">
                      <Button size="sm" variant="outline" className="flex-1">
                        <Edit className="h-4 w-4 mr-1" />
                        Edit
                      </Button>
                      <Button size="sm" variant="outline" className="text-red-400 hover:text-red-300">
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        {/* Clients Tab */}
        <TabsContent value="clients" className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold text-white">Client Management</h2>
            <div className="text-sm text-gray-400">
              Total Clients: {clients.length}
            </div>
          </div>

          <Card className="bg-slate-800/50 border-slate-700">
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="border-slate-700">
                    <TableHead className="text-gray-300">Client ID</TableHead>
                    <TableHead className="text-gray-300">User ID</TableHead>
                    <TableHead className="text-gray-300">KTP Number</TableHead>
                    <TableHead className="text-gray-300">Occupation</TableHead>
                    <TableHead className="text-gray-300">Income</TableHead>
                    <TableHead className="text-gray-300">Joined</TableHead>
                    <TableHead className="text-gray-300">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {clients.map((client) => (
                    <TableRow key={client.id} className="border-slate-700">
                      <TableCell className="text-white font-medium">#{client.id}</TableCell>
                      <TableCell className="text-gray-300">{client.user_id}</TableCell>
                      <TableCell className="text-gray-300">{client.ktp_number || 'N/A'}</TableCell>
                      <TableCell className="text-gray-300">{client.occupation || 'N/A'}</TableCell>
                      <TableCell className="text-gray-300">
                        {client.monthly_income ? formatPrice(client.monthly_income) : 'N/A'}
                      </TableCell>
                      <TableCell className="text-gray-300">{client.created_at.toLocaleDateString()}</TableCell>
                      <TableCell>
                        <div className="flex space-x-2">
                          <Button size="sm" variant="outline">
                            <Eye className="h-4 w-4" />
                          </Button>
                          <Button size="sm" variant="outline">
                            <Edit className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Reservations Tab */}
        <TabsContent value="reservations" className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold text-white">Reservation Management</h2>
            <div className="flex items-center space-x-2">
              <Badge variant="secondary" className="bg-yellow-600">
                {reservations.filter(r => r.status === 'pending').length} Pending
              </Badge>
              <Badge variant="secondary" className="bg-green-600">
                {reservations.filter(r => r.status === 'confirmed').length} Confirmed
              </Badge>
            </div>
          </div>

          <Card className="bg-slate-800/50 border-slate-700">
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="border-slate-700">
                    <TableHead className="text-gray-300">Reservation ID</TableHead>
                    <TableHead className="text-gray-300">Client</TableHead>
                    <TableHead className="text-gray-300">Unit</TableHead>
                    <TableHead className="text-gray-300">Agent</TableHead>
                    <TableHead className="text-gray-300">Date & Time</TableHead>
                    <TableHead className="text-gray-300">Status</TableHead>
                    <TableHead className="text-gray-300">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {reservations.map((reservation) => (
                    <TableRow key={reservation.id} className="border-slate-700">
                      <TableCell className="text-white font-medium">#{reservation.id}</TableCell>
                      <TableCell className="text-gray-300">Client #{reservation.client_id}</TableCell>
                      <TableCell className="text-gray-300">Unit #{reservation.unit_id}</TableCell>
                      <TableCell className="text-gray-300">Agent #{reservation.agent_id}</TableCell>
                      <TableCell className="text-gray-300">
                        {reservation.reservation_date.toLocaleDateString()} {reservation.reservation_time}
                      </TableCell>
                      <TableCell>
                        <Badge className={getStatusColor(reservation.status)}>
                          {reservation.status.toUpperCase()}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex space-x-2">
                          <Button size="sm" variant="outline">
                            <Eye className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
