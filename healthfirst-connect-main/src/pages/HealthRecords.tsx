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
import { ArrowLeft, Plus, Edit, Trash2 } from 'lucide-react';

type HealthRecord = {
  id: string;
  disease_name: string;
  diagnosis_date: string;
  status: string;
  notes: string;
  created_at: string;
  updated_at: string;
  user_id: string;
};

type HealthRecordFormData = {
  disease_name: string;
  diagnosis_date: string;
  status: string;
  notes: string;
};

const HealthRecords = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [records, setRecords] = useState<HealthRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<HealthRecord | null>(null);

  const form = useForm<HealthRecordFormData>();

  useEffect(() => {
    if (user) {
      fetchRecords();
    }
  }, [user]);

  const fetchRecords = async () => {
    try {
      const { data, error } = await supabase
        .from('health_records')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setRecords(data || []);
    } catch (error: any) {
      toast({
        title: "Error",
        description: "Failed to fetch health records.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const onSubmit = async (data: HealthRecordFormData) => {
    if (!user) return;

    try {
      if (editingRecord) {
        const { error } = await supabase
          .from('health_records')
          .update({
            disease_name: data.disease_name,
            diagnosis_date: data.diagnosis_date,
            status: data.status,
            notes: data.notes,
          })
          .eq('id', editingRecord.id);

        if (error) throw error;
        
        toast({
          title: "Success",
          description: "Health record updated successfully.",
        });
      } else {
        const { error } = await supabase
          .from('health_records')
          .insert({
            user_id: user.id,
            disease_name: data.disease_name,
            diagnosis_date: data.diagnosis_date,
            status: data.status,
            notes: data.notes,
          });

        if (error) throw error;
        
        toast({
          title: "Success",
          description: "Health record added successfully.",
        });
      }

      form.reset();
      setEditingRecord(null);
      setIsDialogOpen(false);
      fetchRecords();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const handleEdit = (record: HealthRecord) => {
    setEditingRecord(record);
    form.setValue('disease_name', record.disease_name);
    form.setValue('diagnosis_date', record.diagnosis_date);
    form.setValue('status', record.status);
    form.setValue('notes', record.notes);
    setIsDialogOpen(true);
  };

  const handleDelete = async (id: string) => {
    try {
      const { error } = await supabase
        .from('health_records')
        .delete()
        .eq('id', id);

      if (error) throw error;
      
      toast({
        title: "Success",
        description: "Health record deleted successfully.",
      });
      fetchRecords();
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
    setEditingRecord(null);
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
          <h1 className="text-3xl font-bold">Health Records</h1>
        </div>

        <div className="flex justify-between items-center mb-6">
          <p className="text-muted-foreground">
            Manage your personal health records and medical history.
          </p>
          
          <Dialog open={isDialogOpen} onOpenChange={handleDialogClose}>
            <DialogTrigger asChild>
              <Button onClick={() => setIsDialogOpen(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Add Record
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>
                  {editingRecord ? 'Edit Health Record' : 'Add Health Record'}
                </DialogTitle>
                <DialogDescription>
                  {editingRecord 
                    ? 'Update your health record information.' 
                    : 'Add a new health record to your medical history.'
                  }
                </DialogDescription>
              </DialogHeader>
              
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="disease_name">Disease/Condition Name</Label>
                  <Input
                    id="disease_name"
                    placeholder="e.g., Diabetes, Hypertension"
                    {...form.register('disease_name', { required: true })}
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="diagnosis_date">Diagnosis Date</Label>
                  <Input
                    id="diagnosis_date"
                    type="date"
                    {...form.register('diagnosis_date', { required: true })}
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="status">Status</Label>
                  <Select 
                    onValueChange={(value) => form.setValue('status', value)}
                    defaultValue={editingRecord?.status}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Active">Active</SelectItem>
                      <SelectItem value="Recovered">Recovered</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="notes">Notes</Label>
                  <Textarea
                    id="notes"
                    placeholder="Additional notes about this condition..."
                    {...form.register('notes')}
                  />
                </div>
                
                <div className="flex gap-2 pt-4">
                  <Button type="submit" className="flex-1">
                    {editingRecord ? 'Update Record' : 'Add Record'}
                  </Button>
                  <Button type="button" variant="outline" onClick={handleDialogClose}>
                    Cancel
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {records.length === 0 ? (
          <Card>
            <CardContent className="text-center py-8">
              <p className="text-muted-foreground mb-4">No health records found.</p>
              <Button onClick={() => setIsDialogOpen(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Add Your First Record
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4">
            {records.map((record) => (
              <Card key={record.id}>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="text-lg">{record.disease_name}</CardTitle>
                      <CardDescription>
                        Diagnosed on: {new Date(record.diagnosis_date).toLocaleDateString()}
                      </CardDescription>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                        record.status === 'Active' 
                          ? 'bg-destructive/10 text-destructive' 
                          : 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400'
                      }`}>
                        {record.status}
                      </span>
                      <Button variant="outline" size="sm" onClick={() => handleEdit(record)}>
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button 
                        variant="outline" 
                        size="sm" 
                        onClick={() => handleDelete(record.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                {record.notes && (
                  <CardContent>
                    <p className="text-sm text-muted-foreground">{record.notes}</p>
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

export default HealthRecords;