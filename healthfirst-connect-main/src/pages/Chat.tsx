import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { toast } from '@/components/ui/use-toast';
import { ArrowLeft, Send, User, Stethoscope, Pill } from 'lucide-react';

type ChatMessage = {
  id: string;
  sender_type: string;
  message: string;
  medication_recommendation: any;
  created_at: string;
  user_id: string;
};

type MessageFormData = {
  message: string;
};

const Chat = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(true);

  const form = useForm<MessageFormData>();

  useEffect(() => {
    if (user) {
      fetchMessages();
    }
  }, [user]);

  const fetchMessages = async () => {
    try {
      const { data, error } = await supabase
        .from('chat_messages')
        .select('*')
        .order('created_at', { ascending: true });

      if (error) throw error;
      setMessages(data || []);
    } catch (error: any) {
      toast({
        title: "Error",
        description: "Failed to fetch chat messages.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const onSendMessage = async (data: MessageFormData) => {
    if (!user || !data.message.trim()) return;

    try {
      const { error } = await supabase
        .from('chat_messages')
        .insert({
          user_id: user.id,
          sender_type: 'user',
          message: data.message.trim(),
        });

      if (error) throw error;

      // Simulate doctor response after a delay
      setTimeout(async () => {
        await simulateDoctorResponse(data.message);
      }, 1000);

      form.reset();
      fetchMessages();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const simulateDoctorResponse = async (userMessage: string) => {
    let response = "Thank you for your message. I'll review your symptoms and get back to you with recommendations.";
    let medicationRecommendation = null;

    // Simple keyword-based responses
    const lowerMessage = userMessage.toLowerCase();
    
    if (lowerMessage.includes('headache') || lowerMessage.includes('pain')) {
      response = "I understand you're experiencing pain. For mild headaches, I recommend rest and hydration. If symptoms persist, consider over-the-counter pain relief.";
      medicationRecommendation = {
        name: "Acetaminophen",
        dosage: "500mg",
        frequency: "Every 6 hours as needed",
        duration: "3-5 days"
      };
    } else if (lowerMessage.includes('fever') || lowerMessage.includes('temperature')) {
      response = "Fever can be concerning. Please monitor your temperature regularly. If it exceeds 101°F (38.3°C), consider medication and rest.";
      medicationRecommendation = {
        name: "Ibuprofen",
        dosage: "400mg",
        frequency: "Every 8 hours",
        duration: "As needed for fever"
      };
    } else if (lowerMessage.includes('cough') || lowerMessage.includes('cold')) {
      response = "For cold symptoms, rest and plenty of fluids are key. A cough suppressant may help if the cough is disrupting your sleep.";
      medicationRecommendation = {
        name: "Dextromethorphan",
        dosage: "15mg",
        frequency: "Every 4 hours",
        duration: "7-10 days"
      };
    }

    try {
      const { error } = await supabase
        .from('chat_messages')
        .insert({
          user_id: user?.id,
          sender_type: 'doctor',
          message: response,
          medication_recommendation: medicationRecommendation,
        });

      if (error) throw error;
      fetchMessages();
    } catch (error: any) {
      console.error('Error sending doctor response:', error);
    }
  };

  const addMedicationFromRecommendation = async (recommendation: any) => {
    if (!user) return;

    try {
      const { error } = await supabase
        .from('medications')
        .insert({
          user_id: user.id,
          name: recommendation.name,
          dosage: recommendation.dosage,
          frequency: recommendation.frequency,
          start_date: new Date().toISOString().split('T')[0],
          prescribed_by: 'Dr. Smith (Chat)',
          notes: `Recommended during chat consultation. Duration: ${recommendation.duration}`,
        });

      if (error) throw error;

      toast({
        title: "Success",
        description: "Medication added to your records.",
      });
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  if (loading) {
    return <div className="min-h-screen bg-background flex items-center justify-center">
      <div>Loading...</div>
    </div>;
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8 max-w-4xl">
        <div className="flex items-center gap-4 mb-8">
          <Button 
            variant="outline" 
            size="sm"
            onClick={() => navigate('/dashboard')}
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Dashboard
          </Button>
          <h1 className="text-3xl font-bold">Chat with Doctor</h1>
        </div>

        <Card className="h-[600px] flex flex-col">
          <CardHeader>
            <CardTitle>Medical Consultation</CardTitle>
            <CardDescription>
              Describe your symptoms and get medical advice from our healthcare professionals.
            </CardDescription>
          </CardHeader>
          
          <CardContent className="flex-1 flex flex-col">
            <div className="flex-1 overflow-y-auto space-y-4 mb-4 border rounded-lg p-4 bg-muted/20">
              {messages.length === 0 ? (
                <div className="text-center text-muted-foreground py-8">
                  <Stethoscope className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>No messages yet. Start a conversation with the doctor!</p>
                </div>
              ) : (
                messages.map((message) => (
                  <div key={message.id} className={`flex ${message.sender_type === 'user' ? 'justify-end' : 'justify-start'}`}>
                    <div className={`max-w-[80%] ${
                      message.sender_type === 'user' 
                        ? 'bg-primary text-primary-foreground' 
                        : 'bg-card border'
                    } rounded-lg p-3`}>
                      <div className="flex items-center gap-2 mb-2">
                        {message.sender_type === 'user' ? (
                          <User className="h-4 w-4" />
                        ) : (
                          <Stethoscope className="h-4 w-4" />
                        )}
                        <span className="font-medium text-sm">
                          {message.sender_type === 'user' ? 'You' : 'Dr. Smith'}
                        </span>
                        <span className="text-xs opacity-70">
                          {new Date(message.created_at).toLocaleTimeString()}
                        </span>
                      </div>
                      
                      <p className="text-sm">{message.message}</p>
                      
                      {message.medication_recommendation && (
                        <div className="mt-3 p-3 bg-accent rounded border">
                          <div className="flex items-center gap-2 mb-2">
                            <Pill className="h-4 w-4" />
                            <span className="font-medium text-sm">Medication Recommendation</span>
                          </div>
                          <div className="text-xs space-y-1">
                            <p><strong>Medication:</strong> {message.medication_recommendation.name}</p>
                            <p><strong>Dosage:</strong> {message.medication_recommendation.dosage}</p>
                            <p><strong>Frequency:</strong> {message.medication_recommendation.frequency}</p>
                            <p><strong>Duration:</strong> {message.medication_recommendation.duration}</p>
                          </div>
                          <Button 
                            size="sm" 
                            className="mt-2"
                            onClick={() => addMedicationFromRecommendation(message.medication_recommendation)}
                          >
                            Add to Medications
                          </Button>
                        </div>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
            
            <form onSubmit={form.handleSubmit(onSendMessage)} className="flex gap-2">
              <Input
                placeholder="Describe your symptoms or ask a question..."
                className="flex-1"
                {...form.register('message', { required: true })}
              />
              <Button type="submit" size="icon">
                <Send className="h-4 w-4" />
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Chat;