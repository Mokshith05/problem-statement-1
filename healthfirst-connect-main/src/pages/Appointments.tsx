import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { toast } from '@/components/ui/use-toast';
import { ArrowLeft, Plus, Edit, Trash2, Clock } from 'lucide-react';

type Appointment = {
  id: string;
  doctor_specialization: string;
  appointment_date: string;
  appointment_time: string;
  notes: string;
  status: string;
  created_at: string;
  updated_at: string;
  user_id: string;
};

type AppointmentFormData = {
  doctor_specialization: string;
  appointment_date: string;
  appointment_time: string;
  notes: string;
};

const specializations = [
  'General Medicine',
  'Cardiology',
  'Dermatology',
  'Neurology',
  'Orthopedics',
  'Pediatrics',
  'Psychiatry',
  'Radiology',
  'Gynecology',
  'Oncology',
];

const Appointments = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingAppointment, setEditingAppointment] = useState<Appointment | null>(null);

  const form = useForm<AppointmentFormData>();

  useEffect(() => {
    if (user) {
      fetchAppointments();
    }
  }, [user]);

  const fetchAppointments = async () => {
    try {
      const { data, error } = await supabase
        .from('appointments')
        .select('*')
        .order('appointment_date', { ascending: true });

      if (error) throw error;
      setAppointments(data || []);
    } catch (error: any) {
      toast({
        title: "Error",
        description: "Failed to fetch appointments.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const onSubmit = async (data: AppointmentFormData) => {
    if (!user) return;

    try {
      if (editingAppointment) {
        const { error } = await supabase
          .from('appointments')
          .update({
            doctor_specialization: data.doctor_specialization,
            appointment_date: data.appointment_date,
            appointment_time: data.appointment_time,
            notes: data.notes,
          })
          .eq('id', editingAppointment.id);

        if (error) throw error;
        
        toast({
          title: "Success",
          description: "Appointment updated successfully.",
        });
      } else {
        const { error } = await supabase
          .from('appointments')
          .insert({
            user_id: user.id,
            doctor_specialization: data.doctor_specialization,
            appointment_date: data.appointment_date,
            appointment_time: data.appointment_time,
            notes: data.notes,
          });

        if (error) throw error;
        
        toast({
          title: "Success",
          description: "Appointment booked successfully.",
        });
      }

      form.reset();
      setEditingAppointment(null);
      setIsDialogOpen(false);
      fetchAppointments();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const handleEdit = (appointment: Appointment) => {
    setEditingAppointment(appointment);
    form.setValue('doctor_specialization', appointment.doctor_specialization);
    form.setValue('appointment_date', appointment.appointment_date);
    form.setValue('appointment_time', appointment.appointment_time);
    form.setValue('notes', appointment.notes);
    setIsDialogOpen(true);
  };

  const handleDelete = async (id: string) => {
    try {
      const { error } = await supabase
        .from('appointments')
        .delete()
        .eq('id', id);

      if (error) throw error;
      
      toast({
        title: "Success",
        description: "Appointment cancelled successfully.",
      });
      fetchAppointments();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const handleDialogClose = () => {
    setIsDialogOpen(false);
    setEditingAppointment(null);
    form.reset();
  };

  if (loading) {
    return <div className="min-h-screen bg-background flex items-center justify-center">
      <div>Loading...</div>
    </div>;
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8">
        <div className="flex items-center gap-4 mb-8">
          <Button 
            variant="outline" 
            size="sm"
            onClick={() => navigate('/dashboard')}
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Dashboard
          </Button>
          <h1 className="text-3xl font-bold">Appointments</h1>
        </div>

        <div className="flex justify-between items-center mb-6">
          <p className="text-muted-foreground">
            Book and manage your appointments with healthcare professionals.
          </p>
          
          <Dialog open={isDialogOpen} onOpenChange={handleDialogClose}>
            <DialogTrigger asChild>
              <Button onClick={() => setIsDialogOpen(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Book Appointment
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>
                  {editingAppointment ? 'Edit Appointment' : 'Book Appointment'}
                </DialogTitle>
                <DialogDescription>
                  {editingAppointment 
                    ? 'Update your appointment details.' 
                    : 'Schedule a new appointment with a healthcare professional.'
                  }
                </DialogDescription>
              </DialogHeader>
              
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="doctor_specialization">Doctor Specialization</Label>
                  <Select 
                    onValueChange={(value) => form.setValue('doctor_specialization', value)}
                    defaultValue={editingAppointment?.doctor_specialization}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select specialization" />
                    </SelectTrigger>
                    <SelectContent>
                      {specializations.map((spec) => (
                        <SelectItem key={spec} value={spec}>{spec}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="appointment_date">Appointment Date</Label>
                  <Input
                    id="appointment_date"
                    type="date"
                    min={new Date().toISOString().split('T')[0]}
                    {...form.register('appointment_date', { required: true })}
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="appointment_time">Appointment Time</Label>
                  <Input
                    id="appointment_time"
                    type="time"
                    {...form.register('appointment_time', { required: true })}
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="notes">Notes</Label>
                  <Textarea
                    id="notes"
                    placeholder="Describe your symptoms or reason for visit..."
                    {...form.register('notes')}
                  />
                </div>
                
                <div className="flex gap-2 pt-4">
                  <Button type="submit" className="flex-1">
                    {editingAppointment ? 'Update Appointment' : 'Book Appointment'}
                  </Button>
                  <Button type="button" variant="outline" onClick={handleDialogClose}>
                    Cancel
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {appointments.length === 0 ? (
          <Card>
            <CardContent className="text-center py-8">
              <p className="text-muted-foreground mb-4">No appointments scheduled.</p>
              <Button onClick={() => setIsDialogOpen(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Book Your First Appointment
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4">
            {appointments.map((appointment) => (
              <Card key={appointment.id}>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="text-lg">{appointment.doctor_specialization}</CardTitle>
                      <CardDescription className="flex items-center gap-2">
                        <Clock className="h-4 w-4" />
                        {new Date(appointment.appointment_date).toLocaleDateString()} at {appointment.appointment_time}
                      </CardDescription>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                        appointment.status === 'Scheduled' 
                          ? 'bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400' 
                          : appointment.status === 'Completed'
                          ? 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400'
                          : 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400'
                      }`}>
                        {appointment.status}
                      </span>
                      <Button variant="outline" size="sm" onClick={() => handleEdit(appointment)}>
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button 
                        variant="outline" 
                        size="sm" 
                        onClick={() => handleDelete(appointment.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                {appointment.notes && (
                  <CardContent>
                    <p className="text-sm text-muted-foreground">{appointment.notes}</p>
                  </CardContent>
                )}
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Appointments;