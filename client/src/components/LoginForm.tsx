
import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { trpc } from '@/utils/trpc';
import type { User, LoginInput, CreateUserInput, CreateClientInput } from '../../../server/src/schema';
import { 
  ArrowLeft, Eye, EyeOff, Lock, Mail, User as UserIcon, 
  Phone, MapPin, Briefcase, DollarSign, AlertCircle, CheckCircle
} from 'lucide-react';

interface LoginFormProps {
  onLogin: (user: User) => void;
  onBack: () => void;
}

export function LoginForm({ onLogin, onBack }: LoginFormProps) {
  const [activeTab, setActiveTab] = useState('login');
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string>('');
  const [success, setSuccess] = useState<string>('');

  const [loginForm, setLoginForm] = useState<LoginInput>({
    email: '',
    password: ''
  });

  const [registerForm, setRegisterForm] = useState<CreateUserInput>({
    email: '',
    password: '',
    full_name: '',
    phone: null,
    role: 'client'
  });

  const [clientForm, setClientForm] = useState<CreateClientInput>({
    user_id: 0,
    ktp_number: null,
    ktp_image: null,
    address: null,
    occupation: null,
    monthly_income: null
  });

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');

    try {
      const response = await trpc.login.mutate(loginForm);
      // Extract the user object from the response
      const user = 'user' in response ? response.user : response;
      onLogin(user as User);
    } catch (error) {
      console.error('Login failed:', error);
      setError('Invalid email or password. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');
    setSuccess('');

    try {
      // Create user account
      const user = await trpc.createUser.mutate(registerForm);
      
      // If registering as client, create client profile
      if (registerForm.role === 'client') {
        const clientData: CreateClientInput = {
          ...clientForm,
          user_id: user.id
        };
        await trpc.createClient.mutate(clientData);
      }

      setSuccess('Account created successfully! You can now log in.');
      setActiveTab('login');
      
      // Reset forms
      setRegisterForm({
        email: '',
        password: '',
        full_name: '',
        phone: null,
        role: 'client'
      });
      setClientForm({
        user_id: 0,
        ktp_number: null,
        ktp_image: null,
        address: null,
        occupation: null,
        monthly_income: null
      });
    } catch (error) {
      console.error('Registration failed:', error);
      setError('Registration failed. Please check your information and try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto">
      <Card className="bg-slate-800/50 border-slate-700 backdrop-blur-md">
        <CardHeader className="text-center">
          <div className="flex items-center justify-center mb-4">
            <Button onClick={onBack} variant="ghost" size="sm" className="absolute left-4">
              <ArrowLeft className="h-4 w-4" />
            </Button>
            <div className="flex items-center space-x-2">
              <Lock className="h-6 w-6 text-blue-400" />
              <CardTitle className="text-white text-2xl">HomeTech Portal</CardTitle>
            </div>
          </div>
          <p className="text-gray-400">Access your account or create a new one</p>
        </CardHeader>

        <CardContent>
          {error && (
            <Alert className="mb-4 border-red-600 bg-red-600/10">
              <AlertCircle className="h-4 w-4 text-red-400" />
              <AlertDescription className="text-red-400">{error}</AlertDescription>
            </Alert>
          )}

          {success && (
            <Alert className="mb-4 border-green-600 bg-green-600/10">
              <CheckCircle className="h-4 w-4 text-green-400" />
              <AlertDescription className="text-green-400">{success}</AlertDescription>
            </Alert>
          )}

          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="grid w-full grid-cols-2 bg-slate-700 border-slate-600">
              <TabsTrigger value="login" className="data-[state=active]:bg-blue-600">
                Sign In
              </TabsTrigger>
              <TabsTrigger value="register" className="data-[state=active]:bg-blue-600">
                Register
              </TabsTrigger>
            </TabsList>

            {/* Login Tab */}
            <TabsContent value="login" className="space-y-4">
              <form onSubmit={handleLogin} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="email" className="text-gray-300">Email</Label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                    <Input
                      id="email"
                      type="email"
                      placeholder="Enter your email"
                      value={loginForm.email}
                      onChange={(e) => setLoginForm(prev => ({ ...prev, email: e.target.value }))}
                      className="pl-10 bg-slate-700 border-slate-600 text-white placeholder-gray-400"
                      required
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="password" className="text-gray-300">Password</Label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                    <Input
                      id="password"
                      type={showPassword ? 'text' : 'password'}
                      placeholder="Enter your password"
                      value={loginForm.password}
                      onChange={(e) => setLoginForm(prev => ({ ...prev, password: e.target.value }))}
                      className="pl-10 pr-10 bg-slate-700 border-slate-600 text-white placeholder-gray-400"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-3 text-gray-400 hover:text-white"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <Button 
                  type="submit" 
                  disabled={isLoading}
                  className="w-full bg-blue-600 hover:bg-blue-700"
                >
                  {isLoading ? 'Signing In...' : 'Sign In'}
                </Button>
              </form>

              <div className="text-center text-sm text-gray-400">
                <p>Demo Accounts:</p>
                <div className="mt-2 space-y-1">
                  <p className="text-xs">Admin: admin@hometech.id / admin123</p>
                  <p className="text-xs">Client: client@hometech.id / client123</p>
                </div>
              </div>
            </TabsContent>

            {/* Register Tab */}
            <TabsContent value="register" className="space-y-4">
              <form onSubmit={handleRegister} className="space-y-4">
                {/* Basic Information */}
                <div className="space-y-4">
                  <h4 className="text-white font-medium">Basic Information</h4>
                  
                  <div className="space-y-2">
                    <Label htmlFor="reg-name" className="text-gray-300">Full Name</Label>
                    <div className="relative">
                      <UserIcon className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                      <Input
                        id="reg-name"
                        type="text"
                        placeholder="Enter your full name"
                        value={registerForm.full_name}
                        onChange={(e) => setRegisterForm(prev => ({ ...prev, full_name: e.target.value }))}
                        className="pl-10 bg-slate-700 border-slate-600 text-white placeholder-gray-400"
                        required
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="reg-email" className="text-gray-300">Email</Label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                      <Input
                        id="reg-email"
                        type="email"
                        placeholder="Enter your email"
                        value={registerForm.email}
                        onChange={(e) => setRegisterForm(prev => ({ ...prev, email: e.target.value }))}
                        className="pl-10 bg-slate-700 border-slate-600 text-white placeholder-gray-400"
                        required
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="reg-password" className="text-gray-300">Password</Label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                      <Input
                        id="reg-password"
                        type={showPassword ? 'text' : 'password'}
                        placeholder="Create a password (min. 6 characters)"
                        value={registerForm.password}
                        onChange={(e) => setRegisterForm(prev => ({ ...prev, password: e.target.value }))}
                        className="pl-10 pr-10 bg-slate-700 border-slate-600 text-white placeholder-gray-400"
                        minLength={6}
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-3 text-gray-400 hover:text-white"
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="reg-phone" className="text-gray-300">Phone (Optional)</Label>
                    <div className="relative">
                      <Phone className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                      <Input
                        id="reg-phone"
                        type="tel"
                        placeholder="Enter your phone number"
                        value={registerForm.phone || ''}
                        onChange={(e) => setRegisterForm(prev => ({ 
                          ...prev, 
                          phone: e.target.value || null 
                        }))}
                        className="pl-10 bg-slate-700 border-slate-600 text-white placeholder-gray-400"
                      />
                    </div>
                  </div>
                </div>

                {/* Client Additional Information */}
                {registerForm.role === 'client' && (
                  <div className="space-y-4 pt-4 border-t border-slate-600">
                    <h4 className="text-white font-medium">Additional Information (Optional)</h4>
                    
                    <div className="space-y-2">
                      <Label htmlFor="ktp-number" className="text-gray-300">KTP Number</Label>
                      <Input
                        id="ktp-number"
                        type="text"
                        placeholder="Enter your KTP number"
                        value={clientForm.ktp_number || ''}
                        onChange={(e) => setClientForm(prev => ({ 
                          ...prev, 
                          ktp_number: e.target.value || null 
                        }))}
                        className="bg-slate-700 border-slate-600 text-white placeholder-gray-400"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="address" className="text-gray-300">Address</Label>
                      <div className="relative">
                        <MapPin className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                        <Input
                          id="address"
                          type="text"
                          placeholder="Enter your address"
                          value={clientForm.address || ''}
                          onChange={(e) => setClientForm(prev => ({ 
                            ...prev, 
                            address: e.target.value || null 
                          }))}
                          className="pl-10 bg-slate-700 border-slate-600 text-white placeholder-gray-400"
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="occupation" className="text-gray-300">Occupation</Label>
                      <div className="relative">
                        <Briefcase className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                        <Input
                          id="occupation"
                          type="text"
                          placeholder="Enter your occupation"
                          value={clientForm.occupation || ''}
                          onChange={(e) => setClientForm(prev => ({ 
                            ...prev, 
                            occupation: e.target.value || null 
                          }))}
                          className="pl-10 bg-slate-700 border-slate-600 text-white placeholder-gray-400"
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="income" className="text-gray-300">Monthly Income</Label>
                      <div className="relative">
                        <DollarSign className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                        <Input
                          id="income"
                          type="number"
                          placeholder="Enter monthly income (IDR)"
                          value={clientForm.monthly_income || ''}
                          onChange={(e) => setClientForm(prev => ({ 
                            ...prev, 
                            monthly_income: parseFloat(e.target.value) || null 
                          }))}
                          className="pl-10 bg-slate-700 border-slate-600 text-white placeholder-gray-400"
                        />
                      </div>
                    </div>
                  </div>
                )}

                <Button 
                  type="submit" 
                  disabled={isLoading}
                  className="w-full bg-green-600 hover:bg-green-700"
                >
                  {isLoading ? 'Creating Account...' : 'Create Account'}
                </Button>
              </form>

              <div className="text-center text-xs text-gray-400">
                <p>By registering, you agree to our Terms of Service and Privacy Policy</p>
              </div>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
}
