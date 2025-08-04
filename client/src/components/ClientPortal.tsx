
import { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Progress } from '@/components/ui/progress';
import { trpc } from '@/utils/trpc';
import type { User, Client, Reservation, Booking, CreateBookingInput } from '../../../server/src/schema';
import { 
  Calendar, Home, CreditCard, Clock, CheckCircle, XCircle, AlertCircle, 
  DollarSign, FileText, User as UserIcon,
  Settings, Bell, TrendingUp, Eye, Download, MessageSquare
} from 'lucide-react';

interface ClientPortalProps {
  user: User;
  client: Client;
}

export function ClientPortal({ user, client }: ClientPortalProps) {
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [selectedReservation, setSelectedReservation] = useState<Reservation | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [bookingDialogOpen, setBookingDialogOpen] = useState(false);
  
  const [bookingForm, setBookingForm] = useState<{
    payment_method: 'cash' | 'kpr' | 'installment';
    booking_fee: number;
    ktp_image: string;
    payment_proof: string;
  }>({
    payment_method: 'cash',
    booking_fee: 0,
    ktp_image: '',
    payment_proof: ''
  });

  // Load client data
  const loadReservations = useCallback(async () => {
    try {
      const result = await trpc.getClientReservations.query({ client_id: client.id });
      setReservations(result);
    } catch (error) {
      console.error('Failed to load reservations:', error);
    }
  }, [client.id]);

  const loadBookings = useCallback(async () => {
    try {
      const result = await trpc.getClientBookings.query({ client_id: client.id });
      setBookings(result);
    } catch (error) {
      console.error('Failed to load bookings:', error);
    }
  }, [client.id]);

  useEffect(() => {
    loadReservations();
    loadBookings();
  }, [loadReservations, loadBookings]);

  // Handle booking creation
  const handleCreateBooking = async () => {
    if (!selectedReservation) return;

    setIsLoading(true);
    try {
      const bookingData: CreateBookingInput = {
        reservation_id: selectedReservation.id,
        client_id: client.id,
        unit_id: selectedReservation.unit_id,
        payment_method: bookingForm.payment_method,
        booking_fee: bookingForm.booking_fee,
        total_price: bookingForm.booking_fee * 10, // Assuming total price is 10x booking fee
        ktp_image: bookingForm.ktp_image || null,
        payment_proof: bookingForm.payment_proof || null
      };

      await trpc.createBooking.mutate(bookingData);
      
      setBookingDialogOpen(false);
      setSelectedReservation(null);
      setBookingForm({
        payment_method: 'cash',
        booking_fee: 0,
        ktp_image: '',
        payment_proof: ''
      });
      
      await loadReservations();
      await loadBookings();
      
      alert('Booking created successfully!');
    } catch (error) {
      console.error('Failed to create booking:', error);
      alert('Failed to create booking. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  // Handle reservation cancellation
  const handleCancelReservation = async (reservationId: number, reason: string) => {
    setIsLoading(true);
    try {
      await trpc.cancelReservation.mutate({ id: reservationId, reason });
      await loadReservations();
      alert('Reservation cancelled successfully.');
    } catch (error) {
      console.error('Failed to cancel reservation:', error);
      alert('Failed to cancel reservation. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  // Handle booking cancellation
  const handleCancelBooking = async (bookingId: number, reason: string) => {
    setIsLoading(true);
    try {
      await trpc.cancelBooking.mutate({ id: bookingId, reason });
      await loadBookings();
      alert('Booking cancelled successfully.');
    } catch (error) {
      console.error('Failed to cancel booking:', error);
      alert('Failed to cancel booking. Please try again.');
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
      default: return 'bg-gray-500';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'pending': return <Clock className="h-4 w-4" />;
      case 'confirmed': return <CheckCircle className="h-4 w-4" />;
      case 'cancelled': return <XCircle className="h-4 w-4" />;
      case 'kpr_process': return <FileText className="h-4 w-4" />;
      case 'successful': return <TrendingUp className="h-4 w-4" />;
      default: return <AlertCircle className="h-4 w-4" />;
    }
  };

  const getProgressValue = (status: string) => {
    switch (status) {
      case 'pending': return 25;
      case 'confirmed': return 50;
      case 'kpr_process': return 75;
      case 'successful': return 100;
      default: return 0;
    }
  };

  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white">Client Portal</h1>
          <p className="text-gray-400">Welcome back, {user.full_name}</p>
        </div>
        <div className="flex items-center space-x-4">
          <Button variant="outline" size="sm">
            <Bell className="h-4 w-4 mr-2" />
            Notifications
          </Button>
          <Button variant="outline" size="sm">
            <Settings className="h-4 w-4 mr-2" />
            Settings
          </Button>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-4 bg-slate-800 border-slate-700">
          <TabsTrigger value="dashboard" className="data-[state=active]:bg-blue-600">
            <Home className="h-4 w-4 mr-2" />
            Dashboard
          </TabsTrigger>
          <TabsTrigger value="reservations" className="data-[state=active]:bg-blue-600">
            <Calendar className="h-4 w-4 mr-2" />
            Reservations
          </TabsTrigger>
          <TabsTrigger value="bookings" className="data-[state=active]:bg-blue-600">
            <CreditCard className="h-4 w-4 mr-2" />
            Bookings
          </TabsTrigger>
          <TabsTrigger value="profile" className="data-[state=active]:bg-blue-600">
            <UserIcon className="h-4 w-4 mr-2" />
            Profile
          </TabsTrigger>
        </TabsList>

        {/* Dashboard Tab */}
        <TabsContent value="dashboard" className="space-y-6">
          {/* Quick Stats */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card className="bg-gradient-to-r from-blue-600 to-blue-700 border-blue-500">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-blue-100">Active Reservations</CardTitle>
                <Calendar className="h-4 w-4 text-blue-200" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-white">
                  {reservations.filter(r => r.status === 'pending' || r.status === 'confirmed').length}
                </div>
                <p className="text-xs text-blue-200">Pending appointments</p>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-r from-green-600 to-green-700 border-green-500">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-green-100">Total Bookings</CardTitle>
                <CreditCard className="h-4 w-4 text-green-200" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-white">{bookings.length}</div>
                <p className="text-xs text-green-200">Properties purchased</p>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-r from-purple-600 to-purple-700 border-purple-500">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-purple-100">Investment Value</CardTitle>
                <DollarSign className="h-4 w-4 text-purple-200" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-white">
                  {formatPrice(bookings.reduce((sum, booking) => sum + booking.total_price, 0))}
                </div>
                <p className="text-xs text-purple-200">Total investment</p>
              </CardContent>
            </Card>
          </div>

          {/* Recent Activity */}
          <Card className="bg-slate-800/50 border-slate-700">
            <CardHeader>
              <CardTitle className="text-white">Recent Activity</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {[...reservations.slice(0, 3), ...bookings.slice(0, 2)].map((item, index) => {
                  const isReservation = 'reservation_date' in item;
                  return (
                    <div key={`${isReservation ? 'res' : 'book'}-${item.id}-${index}`} className="flex items-center space-x-4 p-3 bg-slate-700/50 rounded-lg">
                      <div className={`p-2 rounded-full ${getStatusColor(item.status)}`}>
                        {getStatusIcon(item.status)}
                      </div>
                      <div className="flex-1">
                        <p className="text-white font-medium">
                          {isReservation ? 'Reservation' : 'Booking'} #{item.id}
                        </p>
                        <p className="text-gray-400 text-sm">
                          {isReservation 
                            ? `Scheduled for ${(item as Reservation).reservation_date.toLocaleDateString()}`
                            : `Total: ${formatPrice((item as Booking).total_price)}`
                          }
                        </p>
                      </div>
                      <Badge className={getStatusColor(item.status)}>
                        {item.status.replace('_', ' ').toUpperCase()}
                      </Badge>
                    </div>
                  );
                })}
                
                {reservations.length === 0 && bookings.length === 0 && (
                  <div className="text-center py-8 text-gray-400">
                    <Calendar className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p>No recent activity</p>
                    <p className="text-sm">Start by making a reservation</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Reservations Tab */}
        <TabsContent value="reservations" className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold text-white">My Reservations</h2>
            <div className="flex items-center space-x-2">
              <Badge variant="secondary" className="bg-yellow-600">
                {reservations.filter(r => r.status === 'pending').length} Pending
              </Badge>
              <Badge variant="secondary" className="bg-green-600">
                {reservations.filter(r => r.status === 'confirmed').length} Confirmed
              </Badge>
            </div>
          </div>

          {reservations.length === 0 ? (
            <Card className="bg-slate-800/50 border-slate-700">
              <CardContent className="text-center py-12">
                <Calendar className="h-16 w-16 mx-auto mb-4 opacity-50 text-gray-400" />
                <h3 className="text-xl font-semibold text-white mb-2">No Reservations Yet</h3>
                <p className="text-gray-400 mb-4">Start exploring properties and make your first reservation</p>
                <Button className="bg-blue-600 hover:bg-blue-700">
                  Browse Properties
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-6">
              {reservations.map((reservation) => (
                <Card key={reservation.id} className="bg-slate-800/50 border-slate-700">
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-white">Reservation #{reservation.id}</CardTitle>
                      <Badge className={getStatusColor(reservation.status)}>
                        {reservation.status.toUpperCase()}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                      <div>
                        <span className="text-gray-400">Unit:</span>
                        <p className="text-white">Unit #{reservation.unit_id}</p>
                      </div>
                      <div>
                        <span className="text-gray-400">Agent:</span>
                        <p className="text-white">Agent #{reservation.agent_id}</p>
                      </div>
                      <div>
                        <span className="text-gray-400">Date & Time:</span>
                        <p className="text-white">
                          {reservation.reservation_date.toLocaleDateString()} at {reservation.reservation_time}
                        </p>
                      </div>
                    </div>

                    {reservation.notes && (
                      <div>
                        <span className="text-gray-400 text-sm">Notes:</span>
                        <p className="text-white text-sm bg-slate-700 p-2 rounded">{reservation.notes}</p>
                      </div>
                    )}

                    <div className="flex space-x-2">
                      <Dialog>
                        <DialogTrigger asChild>
                          <Button variant="outline" size="sm">
                            <Eye className="h-4 w-4 mr-2" />
                            View Details
                          </Button>
                        </DialogTrigger>
                        <DialogContent className="bg-slate-800 border-slate-700 text-white">
                          <DialogHeader>
                            <DialogTitle>Reservation Details #{reservation.id}</DialogTitle>
                          </DialogHeader>
                          <div className="space-y-4">
                            <div className="grid grid-cols-2 gap-4">
                              <div>
                                <label className="text-sm text-gray-400">Unit ID</label>
                                <p className="text-white">{reservation.unit_id}</p>
                              </div>
                              <div>
                                <label className="text-sm text-gray-400">Agent ID</label>
                                <p className="text-white">{reservation.agent_id}</p>
                              </div>
                              <div>
                                <label className="text-sm text-gray-400">Date</label>
                                <p className="text-white">{reservation.reservation_date.toLocaleDateString()}</p>
                              </div>
                              <div>
                                <label className="text-sm text-gray-400">Time</label>
                                <p className="text-white">{reservation.reservation_time}</p>
                              </div>
                            </div>
                            <div>
                              <label className="text-sm text-gray-400">Status</label>
                              <div className="mt-1">
                                <Badge className={getStatusColor(reservation.status)}>
                                  {reservation.status.toUpperCase()}
                                </Badge>
                              </div>
                            </div>
                          </div>
                        </DialogContent>
                      </Dialog>

                      {reservation.status === 'confirmed' && (
                        <Dialog 
                          open={bookingDialogOpen && selectedReservation?.id === reservation.id}
                          onOpenChange={(open) => {
                            setBookingDialogOpen(open);
                            if (open) setSelectedReservation(reservation);
                            else setSelectedReservation(null);
                          }}
                        >
                          <DialogTrigger asChild>
                            <Button size="sm" className="bg-green-600 hover:bg-green-700">
                              <CreditCard className="h-4 w-4 mr-2" />
                              Proceed to Booking
                            </Button>
                          </DialogTrigger>
                          <DialogContent className="bg-slate-800 border-slate-700 text-white max-w-2xl">
                            <DialogHeader>
                              <DialogTitle>Create Booking for Reservation #{reservation.id}</DialogTitle>
                            </DialogHeader>
                            <div className="space-y-6">
                              {/* Reservation Summary */}
                              <Card className="bg-slate-700 border-slate-600">
                                <CardContent className="p-4">
                                  <h4 className="font-semibold mb-2">Reservation Summary</h4>
                                  <div className="grid grid-cols-2 gap-4 text-sm">
                                    <div>Unit: #{reservation.unit_id}</div>
                                    <div>Agent: #{reservation.agent_id}</div>
                                    <div>Date: {reservation.reservation_date.toLocaleDateString()}</div>
                                    <div>Time: {reservation.reservation_time}</div>
                                  </div>
                                </CardContent>
                              </Card>

                              {/* Payment Method */}
                              <div>
                                <label className="block text-sm font-medium mb-2">Payment Method</label>
                                <Select 
                                  value={bookingForm.payment_method}
                                  onValueChange={(value: 'cash' | 'kpr' | 'installment') => 
                                    setBookingForm(prev => ({ ...prev, payment_method: value }))
                                  }
                                >
                                  <SelectTrigger className="bg-slate-700 border-slate-600">
                                    <SelectValue />
                                  </SelectTrigger>
                                  <SelectContent className="bg-slate-700 border-slate-600">
                                    <SelectItem value="cash">Cash Payment</SelectItem>
                                    <SelectItem value="kpr">KPR (Mortgage)</SelectItem>
                                    <SelectItem value="installment">Installment</SelectItem>
                                  </SelectContent>
                                </Select>
                              </div>

                              {/* Booking Fee */}
                              <div>
                                <label className="block text-sm font-medium mb-2">Booking Fee</label>
                                <Input
                                  type="number"
                                  placeholder="Enter booking fee amount"
                                  value={bookingForm.booking_fee}
                                  onChange={(e) => setBookingForm(prev => ({ 
                                    ...prev, 
                                    booking_fee: parseFloat(e.target.value) || 0 
                                  }))}
                                  className="bg-slate-700 border-slate-600"
                                />
                                <p className="text-xs text-gray-400 mt-1">
                                  Estimated total price: {formatPrice(bookingForm.booking_fee * 10)}
                                </p>
                              </div>

                              {/* KTP Image Upload */}
                              <div>
                                <label className="block text-sm font-medium mb-2">KTP Image URL</label>
                                <Input
                                  placeholder="Enter KTP image URL"
                                  value={bookingForm.ktp_image}
                                  onChange={(e) => setBookingForm(prev => ({ ...prev, ktp_image: e.target.value }))}
                                  className="bg-slate-700 border-slate-600"
                                />
                              </div>

                              {/* Payment Proof */}
                              <div>
                                <label className="block text-sm font-medium mb-2">Payment Proof URL (Optional)</label>
                                <Input
                                  placeholder="Enter payment proof URL"
                                  value={bookingForm.payment_proof}
                                  onChange={(e) => setBookingForm(prev => ({ ...prev, payment_proof: e.target.value }))}
                                  className="bg-slate-700 border-slate-600"
                                />
                              </div>

                              {/* Action Buttons */}
                              <div className="flex space-x-3">
                                <Button
                                  onClick={handleCreateBooking}
                                  disabled={!bookingForm.booking_fee || isLoading}
                                  className="flex-1 bg-green-600 hover:bg-green-700"
                                >
                                  {isLoading ? 'Creating Booking...' : 'Create Booking'}
                                </Button>
                                <Button
                                  variant="outline"
                                  onClick={() => setBookingDialogOpen(false)}
                                  disabled={isLoading}
                                >
                                  Cancel
                                </Button>
                              </div>
                            </div>
                          </DialogContent>
                        </Dialog>
                      )}

                      {(reservation.status === 'pending' || reservation.status === 'confirmed') && (
                        <Button
                          size="sm"
                          variant="outline"
                          className="text-red-400 hover:text-red-300"
                          onClick={() => {
                            const reason = prompt('Please provide a reason for cancellation:');
                            if (reason) {
                              handleCancelReservation(reservation.id, reason);
                            }
                          }}
                        >
                          <XCircle className="h-4 w-4 mr-2" />
                          Cancel
                        </Button>
                      )}
                    </div>

                    {reservation.cancellation_reason && (
                      <Alert>
                        <AlertCircle className="h-4 w-4" />
                        <AlertDescription>
                          Cancellation Reason: {reservation.cancellation_reason}
                        </AlertDescription>
                      </Alert>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        {/* Bookings Tab */}
        <TabsContent value="bookings" className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold text-white">My Bookings</h2>
            <div className="flex items-center space-x-2">
              <Badge variant="secondary" className="bg-blue-600">
                {bookings.filter(b => b.status === 'kpr_process').length} KPR Process
              </Badge>
              <Badge variant="secondary" className="bg-purple-600">
                {bookings.filter(b => b.status === 'successful').length} Successful
              </Badge>
            </div>
          </div>

          {bookings.length === 0 ? (
            <Card className="bg-slate-800/50 border-slate-700">
              <CardContent className="text-center py-12">
                <CreditCard className="h-16 w-16 mx-auto mb-4 opacity-50 text-gray-400" />
                <h3 className="text-xl font-semibold text-white mb-2">No Bookings Yet</h3>
                <p className="text-gray-400 mb-4">Make a reservation first, then proceed to booking</p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-6">
              {bookings.map((booking) => (
                <Card key={booking.id} className="bg-slate-800/50 border-slate-700">
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-white">Booking #{booking.id}</CardTitle>
                      <Badge className={getStatusColor(booking.status)}>
                        {booking.status.replace('_', ' ').toUpperCase()}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {/* Progress Bar */}
                    <div>
                      <div className="flex justify-between text-sm mb-2">
                        <span className="text-gray-400">Progress</span>
                        <span className="text-white">{getProgressValue(booking.status)}%</span>
                      </div>
                      <Progress value={getProgressValue(booking.status)} className="h-2" />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-sm">
                      <div>
                        <span className="text-gray-400">Unit:</span>
                        <p className="text-white">Unit #{booking.unit_id}</p>
                      </div>
                      <div>
                        <span className="text-gray-400">Payment Method:</span>
                        <p className="text-white capitalize">{booking.payment_method}</p>
                      </div>
                      <div>
                        <span className="text-gray-400">Booking Fee:</span>
                        <p className="text-white">{formatPrice(booking.booking_fee)}</p>
                      </div>
                      <div>
                        <span className="text-gray-400">Total Price:</span>
                        <p className="text-white font-semibold">{formatPrice(booking.total_price)}</p>
                      </div>
                    </div>

                    <div className="flex space-x-2">
                      <Dialog>
                        <DialogTrigger asChild>
                          <Button variant="outline" size="sm">
                            <Eye className="h-4 w-4 mr-2" />
                            View Details
                          </Button>
                        </DialogTrigger>
                        <DialogContent className="bg-slate-800 border-slate-700 text-white max-w-2xl">
                          <DialogHeader>
                            <DialogTitle>Booking Details #{booking.id}</DialogTitle>
                          </DialogHeader>
                          <div className="space-y-4">
                            <div className="grid grid-cols-2 gap-4">
                              <div>
                                <label className="text-sm text-gray-400">Unit ID</label>
                                <p className="text-white">{booking.unit_id}</p>
                              </div>
                              <div>
                                <label className="text-sm text-gray-400">Payment Method</label>
                                <p className="text-white capitalize">{booking.payment_method}</p>
                              </div>
                              <div>
                                <label className="text-sm text-gray-400">Booking Fee</label>
                                <p className="text-white">{formatPrice(booking.booking_fee)}</p>
                              </div>
                              <div>
                                <label className="text-sm text-gray-400">Total Price</label>
                                <p className="text-white">{formatPrice(booking.total_price)}</p>
                              </div>
                            </div>
                            
                            <div>
                              <label className="text-sm text-gray-400">Status Progress</label>
                              <div className="mt-2">
                                <Progress value={getProgressValue(booking.status)} className="h-3" />
                                <p className="text-center text-sm mt-1">{getProgressValue(booking.status)}% Complete</p>
                              </div>
                            </div>

                            {booking.admin_notes && (
                              <div>
                                <label className="text-sm text-gray-400">Admin Notes</label>
                                <p className="text-white bg-slate-700 p-3 rounded">{booking.admin_notes}</p>
                              </div>
                            )}
                          </div>
                        </DialogContent>
                      </Dialog>

                      {booking.status === 'pending' && (
                        <Button
                          size="sm"
                          variant="outline"
                          className="text-red-400 hover:text-red-300"
                          onClick={() => {
                            const reason = prompt('Please provide a reason for cancellation:');
                            if (reason) {
                              handleCancelBooking(booking.id, reason);
                            }
                          }}
                        >
                          <XCircle className="h-4 w-4 mr-2" />
                          Cancel
                        </Button>
                      )}

                      {booking.status === 'successful' && (
                        <Button size="sm" className="bg-green-600 hover:bg-green-700">
                          <Download className="h-4 w-4 mr-2" />
                          Download Certificate
                        </Button>
                      )}
                    </div>

                    {booking.cancellation_reason && (
                      <Alert>
                        <AlertCircle className="h-4 w-4" />
                        <AlertDescription>
                          Cancellation Reason: {booking.cancellation_reason}
                        </AlertDescription>
                      </Alert>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        {/* Profile Tab */}
        <TabsContent value="profile" className="space-y-6">
          <Card className="bg-slate-800/50 border-slate-700">
            <CardHeader>
              <CardTitle className="text-white">Profile Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="text-sm text-gray-400">Full Name</label>
                  <p className="text-white font-medium">{user.full_name}</p>
                </div>
                <div>
                  <label className="text-sm text-gray-400">Email</label>
                  <p className="text-white">{user.email}</p>
                </div>
                <div>
                  <label className="text-sm text-gray-400">Phone</label>
                  <p className="text-white">{user.phone || 'Not provided'}</p>
                </div>
                <div>
                  <label className="text-sm text-gray-400">Role</label>
                  <Badge variant="secondary">{user.role.toUpperCase()}</Badge>
                </div>
                <div>
                  <label className="text-sm text-gray-400">KTP Number</label>
                  <p className="text-white">{client.ktp_number || 'Not provided'}</p>
                </div>
                <div>
                  <label className="text-sm text-gray-400">Occupation</label>
                  <p className="text-white">{client.occupation || 'Not provided'}</p>
                </div>
                <div>
                  <label className="text-sm text-gray-400">Monthly Income</label>
                  <p className="text-white">
                    {client.monthly_income ? formatPrice(client.monthly_income) : 'Not provided'}
                  </p>
                </div>
                <div>
                  <label className="text-sm text-gray-400">Member Since</label>
                  <p className="text-white">{client.created_at.toLocaleDateString()}</p>
                </div>
              </div>

              {client.address && (
                <div>
                  <label className="text-sm text-gray-400">Address</label>
                  <p className="text-white bg-slate-700 p-3 rounded">{client.address}</p>
                </div>
              )}

              <div className="flex space-x-4">
                <Button variant="outline">
                  <Settings className="h-4 w-4 mr-2" />
                  Edit Profile
                </Button>
                <Button variant="outline">
                  <MessageSquare className="h-4 w-4 mr-2" />
                  Contact Support
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
