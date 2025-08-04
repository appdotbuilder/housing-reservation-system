
import { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Calendar } from '@/components/ui/calendar';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { trpc } from '@/utils/trpc';
import type { Property, Unit, Block, Agent, User, Client, CreateReservationInput } from '../../../server/src/schema';
import { 
  ArrowLeft, MapPin, Building, Home, Bed, Bath, Square, 
  Calendar as CalendarIcon, Star, CheckCircle, 
  AlertCircle, Camera
} from 'lucide-react';

interface PropertyViewProps {
  propertyId: number;
  onBack: () => void;
  currentUser: User | null;
  currentClient: Client | null;
}

export function PropertyView({ propertyId, onBack, currentUser, currentClient }: PropertyViewProps) {
  const [property, setProperty] = useState<Property | null>(null);
  const [blocks, setBlocks] = useState<Block[]>([]);
  const [units, setUnits] = useState<Unit[]>([]);
  const [agents, setAgents] = useState<Agent[]>([]);
  const [selectedUnit, setSelectedUnit] = useState<Unit | null>(null);
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(undefined);
  const [availableTimeSlots, setAvailableTimeSlots] = useState<string[]>([]);
  const [selectedTimeSlot, setSelectedTimeSlot] = useState<string>('');
  const [selectedAgent, setSelectedAgent] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [reservationDialogOpen, setReservationDialogOpen] = useState(false);
  const [reservationForm, setReservationForm] = useState({
    notes: ''
  });

  // Load property data
  const loadPropertyData = useCallback(async () => {
    setIsLoading(true);
    try {
      const [propertyData, blocksData, agentsData] = await Promise.all([
        trpc.getPropertyById.query(propertyId),
        trpc.getBlocksByPropertyId.query(propertyId),
        trpc.getAgents.query()
      ]);
      
      setProperty(propertyData);
      setBlocks(blocksData);
      setAgents(agentsData.filter(agent => agent.is_active));

      // Load units for all blocks
      if (blocksData.length > 0) {
        const allUnits = await Promise.all(
          blocksData.map(block => trpc.getUnitsByBlockId.query(block.id))
        );
        setUnits(allUnits.flat());
      }
    } catch (error) {
      console.error('Failed to load property data:', error);
    } finally {
      setIsLoading(false);
    }
  }, [propertyId]);

  useEffect(() => {
    loadPropertyData();
  }, [loadPropertyData]);

  // Load available time slots when date and agent are selected
  const loadTimeSlots = useCallback(async (agentId: number, date: Date) => {
    try {
      const slots = await trpc.getAvailableTimeSlots.query({
        agent_id: agentId,
        date: date
      });
      setAvailableTimeSlots(slots);
    } catch (error) {
      console.error('Failed to load time slots:', error);
      setAvailableTimeSlots([]);
    }
  }, []);

  useEffect(() => {
    if (selectedAgent && selectedDate) {
      loadTimeSlots(selectedAgent, selectedDate);
    }
  }, [selectedAgent, selectedDate, loadTimeSlots]);

  const handleReservation = async () => {
    if (!selectedUnit || !currentClient || !selectedDate || !selectedTimeSlot || !selectedAgent) {
      return;
    }

    setIsLoading(true);
    try {
      const reservationData: CreateReservationInput = {
        client_id: currentClient.id,
        unit_id: selectedUnit.id,
        agent_id: selectedAgent,
        reservation_date: selectedDate,
        reservation_time: selectedTimeSlot,
        notes: reservationForm.notes || null
      };

      await trpc.createReservation.mutate(reservationData);
      
      setReservationDialogOpen(false);
      setSelectedUnit(null);
      setReservationForm({ notes: '' });
      setSelectedDate(undefined);
      setSelectedTimeSlot('');
      setSelectedAgent(null);
      
      // Reload property data to update unit statuses
      await loadPropertyData();
      
      alert('Reservation created successfully!');
    } catch (error) {
      console.error('Failed to create reservation:', error);
      alert('Failed to create reservation. Please try again.');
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
      case 'available': return 'bg-green-500';
      case 'reserved': return 'bg-yellow-500';
      case 'booked': return 'bg-blue-500';
      case 'sold': return 'bg-purple-500';
      default: return 'bg-gray-500';
    }
  };

  const getTimeSlotDescription = (time: string) => {
    const hour = parseInt(time.split(':')[0]);
    if (hour >= 9 && hour < 12) return 'Morning visit - Great for natural lighting';
    if (hour >= 12 && hour < 15) return 'Afternoon visit - Peak activity time';
    if (hour >= 15 && hour <= 17) return 'Evening visit - Sunset view available';
    return 'Available slot';
  };

  if (isLoading && !property) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center text-white">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-400 mx-auto mb-4"></div>
          <p>Loading property details...</p>
        </div>
      </div>
    );
  }

  if (!property) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center text-white">
          <Building className="h-16 w-16 mx-auto mb-4 opacity-50" />
          <p className="text-xl mb-4">Property not found</p>
          <Button onClick={onBack} variant="outline">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Go Back
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      {/* Header */}
      <div className="bg-slate-800/50 backdrop-blur-md border-b border-slate-700 sticky top-16 z-40">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <Button onClick={onBack} variant="outline" size="sm">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back
              </Button>
              <div>
                <h1 className="text-2xl font-bold text-white">{property.name}</h1>
                <div className="flex items-center text-gray-400">
                  <MapPin className="h-4 w-4 mr-1" />
                  {property.location}
                </div>
              </div>
            </div>
            <Badge variant="secondary" className="bg-green-600">
              {units.filter(u => u.status === 'available').length} Available Units
            </Badge>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-8">
        {/* Property Hero Section */}
        <div className="grid lg:grid-cols-2 gap-8 mb-12">
          <div className="relative">
            <img
              src={property.image_url || "https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80"}
              alt={property.name}
              className="w-full h-96 object-cover rounded-lg"
            />
            <div className="absolute top-4 left-4">
              <Badge className="bg-blue-600 text-white">Featured Property</Badge>
            </div>
          </div>
          
          <Card className="bg-slate-800/50 border-slate-700">
            <CardHeader>
              <CardTitle className="text-white text-2xl">{property.name}</CardTitle>
              <div className="flex items-center text-gray-400">
                <MapPin className="h-4 w-4 mr-1" />
                {property.location}
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-gray-300">
                {property.description || 'Modern residential complex with premium facilities and strategic location.'}
              </p>
              
              {property.developer && (
                <div>
                  <span className="text-sm text-gray-400">Developer:</span>
                  <p className="text-white font-medium">{property.developer}</p>
                </div>
              )}

              {property.facilities && (
                <div>
                  <span className="text-sm text-gray-400">Facilities:</span>
                  <div className="grid grid-cols-2 gap-2 mt-2">
                    {property.facilities.split(',').map((facility, index) => (
                      <div key={index} className="flex items-center text-sm text-gray-300">
                        <CheckCircle className="h-4 w-4 mr-2 text-green-400" />
                        {facility.trim()}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-4 pt-4 border-t border-slate-700">
                <div className="text-center">
                  <div className="text-2xl font-bold text-blue-400">{blocks.length}</div>
                  <div className="text-sm text-gray-400">Blocks</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-green-400">{units.length}</div>
                  <div className="text-sm text-gray-400">Total Units</div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Units Section */}
        <div className="mb-12">
          <h2 className="text-3xl font-bold text-white mb-8">Available Units</h2>
          
          {blocks.length === 0 ? (
            <div className="text-center text-gray-400 py-12">
              <Building className="h-16 w-16 mx-auto mb-4 opacity-50" />
              <p className="text-xl">No blocks available</p>
            </div>
          ) : (
            <div className="space-y-8">
              {blocks.map((block) => {
                const blockUnits = units.filter(unit => unit.block_id === block.id);
                
                return (
                  <div key={block.id}>
                    <h3 className="text-xl font-semibold text-white mb-4 flex items-center">
                      <Building className="h-5 w-5 mr-2" />
                      {block.block_name} ({blockUnits.length} units)
                    </h3>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                      {blockUnits.map((unit) => (
                        <Card 
                          key={unit.id} 
                          className="bg-slate-800/50 border-slate-700 hover:bg-slate-800/70 transition-all duration-300"
                        >
                          <div className="relative">
                            <img
                              src={unit.floor_plan_image || "https://images.unsplash.com/photo-1600566753190-17f0baa2a6c3?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&q=80"}
                              alt={`Unit ${unit.unit_number}`}
                              className="w-full h-40 object-cover rounded-t-lg"
                            />
                            <div className="absolute top-2 right-2">
                              <Badge className={getStatusColor(unit.status)}>
                                {unit.status.toUpperCase()}
                              </Badge>
                            </div>
                          </div>
                          
                          <CardHeader>
                            <CardTitle className="text-white">Unit {unit.unit_number}</CardTitle>
                            <div className="text-gray-400 text-sm">{unit.unit_type}</div>
                          </CardHeader>
                          
                          <CardContent className="space-y-4">
                            <div className="grid grid-cols-2 gap-4 text-sm">
                              <div className="flex items-center text-gray-300">
                                <Square className="h-4 w-4 mr-1" />
                                {unit.land_area}m² land
                              </div>
                              <div className="flex items-center text-gray-300">
                                <Home className="h-4 w-4 mr-1" />
                                {unit.building_area}m² building
                              </div>
                              <div className="flex items-center text-gray-300">
                                <Bed className="h-4 w-4 mr-1" />
                                {unit.bedrooms} bedrooms
                              </div>
                              <div className="flex items-center text-gray-300">
                                <Bath className="h-4 w-4 mr-1" />
                                {unit.bathrooms} bathrooms
                              </div>
                            </div>
                            
                            <div className="pt-2 border-t border-slate-700">
                              <div className="text-2xl font-bold text-white mb-2">
                                {formatPrice(unit.price)}
                              </div>
                              
                              {unit.description && (
                                <p className="text-gray-400 text-sm mb-3">{unit.description}</p>
                              )}
                              
                              <div className="flex space-x-2">
                                <Button variant="outline" size="sm" className="flex-1">
                                  <Camera className="h-4 w-4 mr-1" />
                                  View Details
                                </Button>
                                
                                {unit.status === 'available' && currentUser && currentClient ? (
                                  <Dialog 
                                    open={reservationDialogOpen && selectedUnit?.id === unit.id}
                                    onOpenChange={(open) => {
                                      setReservationDialogOpen(open);
                                      if (open) setSelectedUnit(unit);
                                      else setSelectedUnit(null);
                                    }}
                                  >
                                    <DialogTrigger asChild>
                                      <Button size="sm" className="bg-blue-600 hover:bg-blue-700">
                                        <CalendarIcon className="h-4 w-4 mr-1" />
                                        Reserve
                                      </Button>
                                    </DialogTrigger>
                                    <DialogContent className="bg-slate-800 border-slate-700 text-white max-w-2xl">
                                      <DialogHeader>
                                        <DialogTitle>Reserve Unit {unit.unit_number}</DialogTitle>
                                      </DialogHeader>
                                      <div className="space-y-6">
                                        {/* Unit Summary */}
                                        <Card className="bg-slate-700 border-slate-600">
                                          <CardContent className="p-4">
                                            <div className="flex justify-between items-center">
                                              <div>
                                                <h4 className="font-semibold">Unit {unit.unit_number}</h4>
                                                <p className="text-sm text-gray-400">{unit.unit_type}</p>
                                              </div>
                                              <div className="text-right">
                                                <div className="text-xl font-bold">{formatPrice(unit.price)}</div>
                                                <div className="text-sm text-gray-400">{unit.bedrooms}BR • {unit.bathrooms}BA</div>
                                              </div>
                                            </div>
                                          </CardContent>
                                        </Card>

                                        {/* Agent Selection */}
                                        <div>
                                          <label className="block text-sm font-medium mb-2">Select Agent</label>
                                          <Select onValueChange={(value) => setSelectedAgent(parseInt(value))}>
                                            <SelectTrigger className="bg-slate-700 border-slate-600">
                                              <SelectValue placeholder="Choose an agent" />
                                            </SelectTrigger>
                                            <SelectContent className="bg-slate-700 border-slate-600">
                                              {agents.map((agent) => (
                                                <SelectItem key={agent.id} value={agent.id.toString()}>
                                                  Agent {agent.agent_code} - {agent.bio || 'Professional consultant'}
                                                </SelectItem>
                                              ))}
                                            </SelectContent>
                                          </Select>
                                        </div>

                                        {/* Date Selection */}
                                        <div>
                                          <label className="block text-sm font-medium mb-2">Select Date</label>
                                          <Calendar
                                            mode="single"
                                            selected={selectedDate}
                                            onSelect={setSelectedDate}
                                            disabled={(date) => date < new Date() || date.getDay() === 0}
                                            className="rounded-md border border-slate-600 bg-slate-700"
                                          />
                                        </div>

                                        {/* Time Slot Selection */}
                                        {selectedAgent && selectedDate && (
                                          <div>
                                            <label className="block text-sm font-medium mb-2">Select Time Slot</label>
                                            <div className="grid grid-cols-2 gap-2 max-h-40 overflow-y-auto">
                                              {availableTimeSlots.map((slot) => (
                                                <Button
                                                  key={slot}
                                                  variant={selectedTimeSlot === slot ? "default" : "outline"}
                                                  size="sm"
                                                  onClick={() => setSelectedTimeSlot(slot)}
                                                  className="justify-start h-auto p-3"
                                                >
                                                  <div>
                                                    <div className="font-medium">{slot}</div>
                                                    <div className="text-xs opacity-75">
                                                      {getTimeSlotDescription(slot)}
                                                    </div>
                                                  </div>
                                                </Button>
                                              ))}
                                            </div>
                                          </div>
                                        )}

                                        {/* Notes */}
                                        <div>
                                          <label className="block text-sm font-medium mb-2">Additional Notes (Optional)</label>
                                          <Textarea
                                            placeholder="Any specific requirements or questions..."
                                            value={reservationForm.notes}
                                            onChange={(e) => setReservationForm(prev => ({ ...prev, notes: e.target.value }))}
                                            className="bg-slate-700 border-slate-600"
                                          />
                                        </div>

                                        {/* Action Buttons */}
                                        <div className="flex space-x-3">
                                          <Button
                                            onClick={handleReservation}
                                            disabled={!selectedAgent || !selectedDate || !selectedTimeSlot || isLoading}
                                            className="flex-1 bg-blue-600 hover:bg-blue-700"
                                          >
                                            {isLoading ? 'Creating Reservation...' : 'Confirm Reservation'}
                                          </Button>
                                          <Button
                                            variant="outline"
                                            onClick={() => setReservationDialogOpen(false)}
                                            disabled={isLoading}
                                          >
                                            Cancel
                                          </Button>
                                        </div>

                                        {!currentUser && (
                                          <Alert>
                                            <AlertCircle className="h-4 w-4" />
                                            <AlertDescription>
                                              Please log in to make a reservation.
                                            </AlertDescription>
                                          </Alert>
                                        )}
                                      </div>
                                    </DialogContent>
                                  </Dialog>
                                ) : (
                                  <Button size="sm" disabled className="bg-gray-600">
                                    {unit.status === 'available' ? 'Login to Reserve' : unit.status.toUpperCase()}
                                  </Button>
                                )}
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Agents Section */}
        <div className="mb-12">
          <h2 className="text-3xl font-bold text-white mb-8">Our Professional Agents</h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {agents.map((agent) => (
              <Card key={agent.id} className="bg-slate-800/50 border-slate-700">
                <CardHeader className="text-center">
                  <Avatar className="h-20 w-20 mx-auto mb-4">
                    <AvatarImage src={agent.profile_image || undefined} />
                    <AvatarFallback className="bg-blue-600 text-white text-lg">
                      {agent.agent_code.slice(0, 2)}
                    </AvatarFallback>
                  </Avatar>
                  <CardTitle className="text-white">Agent {agent.agent_code}</CardTitle>
                </CardHeader>
                <CardContent className="text-center space-y-4">
                  <p className="text-gray-400 text-sm">{agent.bio || 'Professional property consultant with years of experience'}</p>
                  
                  <div className="flex justify-center items-center space-x-1 text-yellow-400">
                    {[...Array(5)].map((_, i) => (
                      <Star key={i} className="h-4 w-4 fill-current" />
                    ))}
                  </div>
                  
                  <Badge variant={agent.is_active ? "default" : "secondary"} className="mt-4">
                    {agent.is_active ? 'Available Now' : 'Currently Busy'}
                  </Badge>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
