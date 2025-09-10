import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { toast } from '@/components/ui/use-toast';
import { ArrowLeft, Plus, Edit, Trash2, Pill, Clock, Bell } from 'lucide-react';

type Medication = {
  id: string;
  name: string;
  dosage: string;
  frequency: string;
  start_date: string;
  end_date: string;
  prescribed_by: string;
  notes: string;
  created_at: string;
  updated_at: string;
  user_id: string;
};

type MedicationFormData = {
  name: string;
  dosage: string;
  frequency: string;
  start_date: string;
  end_date: string;
  prescribed_by: string;
  notes: string;
};

const Medications = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [medications, setMedications] = useState<Medication[]>([]);
  const [loading, setLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingMedication, setEditingMedication] = useState<Medication | null>(null);

  const form = useForm<MedicationFormData>();

  useEffect(() => {
    if (user) {
      fetchMedications();
    }
  }, [user]);

  const fetchMedications = async () => {
    try {
      const { data, error } = await supabase
        .from('medications')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setMedications(data || []);
    } catch (error: any) {
      toast({
        title: "Error",
        description: "Failed to fetch medications.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const onSubmit = async (data: MedicationFormData) => {
    if (!user) return;

    try {
      if (editingMedication) {
        const { error } = await supabase
          .from('medications')
          .update({
            name: data.name,
            dosage: data.dosage,
            frequency: data.frequency,
            start_date: data.start_date,
            end_date: data.end_date || null,
            prescribed_by: data.prescribed_by,
            notes: data.notes,
          })
          .eq('id', editingMedication.id);

        if (error) throw error;
        
        toast({
          title: "Success",
          description: "Medication updated successfully.",
        });
      } else {
        const { error } = await supabase
          .from('medications')
          .insert({
            user_id: user.id,
            name: data.name,
            dosage: data.dosage,
            frequency: data.frequency,
            start_date: data.start_date,
            end_date: data.end_date || null,
            prescribed_by: data.prescribed_by,
            notes: data.notes,
          });

        if (error) throw error;
        
        toast({
          title: "Success",
          description: "Medication added successfully.",
        });
      }

      form.reset();
      setEditingMedication(null);
      setIsDialogOpen(false);
      fetchMedications();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const handleEdit = (medication: Medication) => {
    setEditingMedication(medication);
    form.setValue('name', medication.name);
    form.setValue('dosage', medication.dosage);
    form.setValue('frequency', medication.frequency);
    form.setValue('start_date', medication.start_date);
    form.setValue('end_date', medication.end_date || '');
    form.setValue('prescribed_by', medication.prescribed_by || '');
    form.setValue('notes', medication.notes || '');
    setIsDialogOpen(true);
  };

  const handleDelete = async (id: string) => {
    try {
      const { error } = await supabase
        .from('medications')
        .delete()
        .eq('id', id);

      if (error) throw error;
      
      toast({
        title: "Success",
        description: "Medication deleted successfully.",
      });
      fetchMedications();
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
    setEditingMedication(null);
    form.reset();
  };

  const isActivemedication = (medication: Medication) => {
    const today = new Date().toISOString().split('T')[0];
    const startDate = medication.start_date;
    const endDate = medication.end_date;
    
    if (!endDate) return true; // No end date means ongoing
    return today >= startDate && today <= endDate;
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
          <h1 className="text-3xl font-bold">Medication Management</h1>
        </div>

        <div className="flex justify-between items-center mb-6">
          <p className="text-muted-foreground">
            Manage your medications and set up reminders for your prescriptions.
          </p>
          
          <Dialog open={isDialogOpen} onOpenChange={handleDialogClose}>
            <DialogTrigger asChild>
              <Button onClick={() => setIsDialogOpen(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Add Medication
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>
                  {editingMedication ? 'Edit Medication' : 'Add Medication'}
                </DialogTitle>
                <DialogDescription>
                  {editingMedication 
                    ? 'Update your medication information.' 
                    : 'Add a new medication to your regimen.'
                  }
                </DialogDescription>
              </DialogHeader>
              
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Medication Name</Label>
                  <Input
                    id="name"
                    placeholder="e.g., Lisinopril, Metformin"
                    {...form.register('name', { required: true })}
                  />
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="dosage">Dosage</Label>
                    <Input
                      id="dosage"
                      placeholder="e.g., 10mg, 500mg"
                      {...form.register('dosage', { required: true })}
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="frequency">Frequency</Label>
                    <Input
                      id="frequency"
                      placeholder="e.g., Twice daily, Once at night"
                      {...form.register('frequency', { required: true })}
                    />
                  </div>
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="start_date">Start Date</Label>
                    <Input
                      id="start_date"
                      type="date"
                      {...form.register('start_date', { required: true })}
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="end_date">End Date (Optional)</Label>
                    <Input
                      id="end_date"
                      type="date"
                      {...form.register('end_date')}
                    />
                  </div>
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="prescribed_by">Prescribed By</Label>
                  <Input
                    id="prescribed_by"
                    placeholder="e.g., Dr. Smith, Dr. Johnson"
                    {...form.register('prescribed_by')}
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="notes">Notes</Label>
                  <Textarea
                    id="notes"
                    placeholder="Additional instructions or notes..."
                    {...form.register('notes')}
                  />
                </div>
                
                <div className="flex gap-2 pt-4">
                  <Button type="submit" className="flex-1">
                    {editingMedication ? 'Update Medication' : 'Add Medication'}
                  </Button>
                  <Button type="button" variant="outline" onClick={handleDialogClose}>
                    Cancel
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {medications.length === 0 ? (
          <Card>
            <CardContent className="text-center py-8">
              <p className="text-muted-foreground mb-4">No medications found.</p>
              <Button onClick={() => setIsDialogOpen(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Add Your First Medication
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4">
            <div className="grid gap-4 lg:grid-cols-2">
              {/* Active Medications */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Pill className="h-5 w-5 text-green-600" />
                    Active Medications ({medications.filter(isActivemedication).length})
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {medications.filter(isActivemedication).length === 0 ? (
                    <p className="text-sm text-muted-foreground">No active medications</p>
                  ) : (
                    medications.filter(isActivemedication).map((medication) => (
                      <div key={medication.id} className="p-3 border rounded-lg">
                        <div className="flex justify-between items-start">
                          <div className="flex-1">
                            <h4 className="font-medium">{medication.name}</h4>
                            <p className="text-sm text-muted-foreground">
                              {medication.dosage} • {medication.frequency}
                            </p>
                            {medication.prescribed_by && (
                              <p className="text-xs text-muted-foreground mt-1">
                                Prescribed by: {medication.prescribed_by}
                              </p>
                            )}
                          </div>
                          <div className="flex items-center gap-2 ml-4">
                            <Button variant="outline" size="sm" onClick={() => handleEdit(medication)}>
                              <Edit className="h-3 w-3" />
                            </Button>
                            <Button variant="outline" size="sm" onClick={() => handleDelete(medication.id)}>
                              <Trash2 className="h-3 w-3" />
                            </Button>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>

              {/* Medication Reminders */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Bell className="h-5 w-5 text-blue-600" />
                    Reminders
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-center py-4">
                    <Clock className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p className="text-sm text-muted-foreground mb-4">
                      Medication reminders feature coming soon!
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Set up notifications to never miss your medication schedule.
                    </p>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* All Medications History */}
            <Card>
              <CardHeader>
                <CardTitle>All Medications</CardTitle>
                <CardDescription>Complete medication history</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {medications.map((medication) => (
                    <div key={medication.id} className="p-4 border rounded-lg">
                      <div className="flex justify-between items-start">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <h4 className="font-medium">{medication.name}</h4>
                            <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                              isActivemedication(medication)
                                ? 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400'
                                : 'bg-gray-100 text-gray-800 dark:bg-gray-900/20 dark:text-gray-400'
                            }`}>
                              {isActivemedication(medication) ? 'Active' : 'Completed'}
                            </span>
                          </div>
                          <p className="text-sm text-muted-foreground">
                            {medication.dosage} • {medication.frequency}
                          </p>
                          <p className="text-xs text-muted-foreground mt-1">
                            From: {new Date(medication.start_date).toLocaleDateString()}
                            {medication.end_date && ` To: ${new Date(medication.end_date).toLocaleDateString()}`}
                          </p>
                          {medication.prescribed_by && (
                            <p className="text-xs text-muted-foreground mt-1">
                              Prescribed by: {medication.prescribed_by}
                            </p>
                          )}
                        </div>
                        <div className="flex items-center gap-2 ml-4">
                          <Button variant="outline" size="sm" onClick={() => handleEdit(medication)}>
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button variant="outline" size="sm" onClick={() => handleDelete(medication.id)}>
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                      {medication.notes && (
                        <p className="text-sm text-muted-foreground mt-2 pt-2 border-t">
                          {medication.notes}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
};

export default Medications;