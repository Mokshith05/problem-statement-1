import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { toast } from '@/components/ui/use-toast';
import { ArrowLeft, Download as DownloadIcon, FileText, Calendar, Pill, MessageCircle, User } from 'lucide-react';

const Download = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [selectedSections, setSelectedSections] = useState({
    profile: true,
    healthRecords: true,
    appointments: true,
    medications: true,
    chatHistory: false,
  });
  const [isGenerating, setIsGenerating] = useState(false);

  const sections = [
    {
      key: 'profile',
      title: 'Profile Information',
      description: 'Basic profile and contact information',
      icon: User,
    },
    {
      key: 'healthRecords',
      title: 'Health Records',
      description: 'Medical conditions, diagnoses, and notes',
      icon: FileText,
    },
    {
      key: 'appointments',
      title: 'Appointments',
      description: 'Past and upcoming appointments',
      icon: Calendar,
    },
    {
      key: 'medications',
      title: 'Medications',
      description: 'Current and past medications',
      icon: Pill,
    },
    {
      key: 'chatHistory',
      title: 'Chat History',
      description: 'Doctor consultations and recommendations',
      icon: MessageCircle,
    },
  ];

  const handleSectionChange = (sectionKey: string, checked: boolean) => {
    setSelectedSections(prev => ({
      ...prev,
      [sectionKey]: checked,
    }));
  };

  const generateReport = async () => {
    if (!user) return;

    setIsGenerating(true);
    
    try {
      let reportData: any = {};

      // Fetch selected data sections
      if (selectedSections.profile) {
        const { data: profile } = await supabase
          .from('profiles')
          .select('*')
          .eq('user_id', user.id)
          .single();
        reportData.profile = profile;
      }

      if (selectedSections.healthRecords) {
        const { data: healthRecords } = await supabase
          .from('health_records')
          .select('*')
          .order('diagnosis_date', { ascending: false });
        reportData.healthRecords = healthRecords;
      }

      if (selectedSections.appointments) {
        const { data: appointments } = await supabase
          .from('appointments')
          .select('*')
          .order('appointment_date', { ascending: false });
        reportData.appointments = appointments;
      }

      if (selectedSections.medications) {
        const { data: medications } = await supabase
          .from('medications')
          .select('*')
          .order('start_date', { ascending: false });
        reportData.medications = medications;
      }

      if (selectedSections.chatHistory) {
        const { data: chatMessages } = await supabase
          .from('chat_messages')
          .select('*')
          .order('created_at', { ascending: false });
        reportData.chatHistory = chatMessages;
      }

      // Generate PDF-like content (simplified HTML)
      generatePDFContent(reportData);
      
      toast({
        title: "Success",
        description: "Your health report has been generated and downloaded.",
      });

    } catch (error: any) {
      toast({
        title: "Error",
        description: "Failed to generate report. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsGenerating(false);
    }
  };

  const generatePDFContent = (data: any) => {
    let htmlContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>HealthFirst - Medical Report</title>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; margin: 40px; }
          .header { text-align: center; border-bottom: 2px solid #333; padding-bottom: 20px; margin-bottom: 30px; }
          .section { margin-bottom: 30px; }
          .section-title { color: #333; border-left: 4px solid #007bff; padding-left: 15px; margin-bottom: 15px; }
          table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
          th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
          th { background-color: #f2f2f2; }
          .date { color: #666; font-size: 0.9em; }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>HealthFirst Medical Report</h1>
          <p class="date">Generated on: ${new Date().toLocaleDateString()}</p>
          <p>Patient: ${user?.email}</p>
        </div>
    `;

    if (selectedSections.profile && data.profile) {
      htmlContent += `
        <div class="section">
          <h2 class="section-title">Profile Information</h2>
          <p><strong>Name:</strong> ${data.profile.full_name || 'Not provided'}</p>
          <p><strong>Phone:</strong> ${data.profile.phone || 'Not provided'}</p>
          <p><strong>Date of Birth:</strong> ${data.profile.date_of_birth || 'Not provided'}</p>
          <p><strong>Gender:</strong> ${data.profile.gender || 'Not provided'}</p>
          <p><strong>Address:</strong> ${data.profile.address || 'Not provided'}</p>
        </div>
      `;
    }

    if (selectedSections.healthRecords && data.healthRecords?.length) {
      htmlContent += `
        <div class="section">
          <h2 class="section-title">Health Records</h2>
          <table>
            <tr>
              <th>Condition</th>
              <th>Diagnosis Date</th>
              <th>Status</th>
              <th>Notes</th>
            </tr>
      `;
      data.healthRecords.forEach((record: any) => {
        htmlContent += `
          <tr>
            <td>${record.disease_name}</td>
            <td>${new Date(record.diagnosis_date).toLocaleDateString()}</td>
            <td>${record.status}</td>
            <td>${record.notes || 'No notes'}</td>
          </tr>
        `;
      });
      htmlContent += '</table></div>';
    }

    if (selectedSections.appointments && data.appointments?.length) {
      htmlContent += `
        <div class="section">
          <h2 class="section-title">Appointments</h2>
          <table>
            <tr>
              <th>Specialization</th>
              <th>Date</th>
              <th>Time</th>
              <th>Status</th>
              <th>Notes</th>
            </tr>
      `;
      data.appointments.forEach((appointment: any) => {
        htmlContent += `
          <tr>
            <td>${appointment.doctor_specialization}</td>
            <td>${new Date(appointment.appointment_date).toLocaleDateString()}</td>
            <td>${appointment.appointment_time}</td>
            <td>${appointment.status}</td>
            <td>${appointment.notes || 'No notes'}</td>
          </tr>
        `;
      });
      htmlContent += '</table></div>';
    }

    if (selectedSections.medications && data.medications?.length) {
      htmlContent += `
        <div class="section">
          <h2 class="section-title">Medications</h2>
          <table>
            <tr>
              <th>Medication</th>
              <th>Dosage</th>
              <th>Frequency</th>
              <th>Start Date</th>
              <th>End Date</th>
              <th>Prescribed By</th>
            </tr>
      `;
      data.medications.forEach((medication: any) => {
        htmlContent += `
          <tr>
            <td>${medication.name}</td>
            <td>${medication.dosage}</td>
            <td>${medication.frequency}</td>
            <td>${new Date(medication.start_date).toLocaleDateString()}</td>
            <td>${medication.end_date ? new Date(medication.end_date).toLocaleDateString() : 'Ongoing'}</td>
            <td>${medication.prescribed_by || 'Not specified'}</td>
          </tr>
        `;
      });
      htmlContent += '</table></div>';
    }

    htmlContent += `
        <div class="section">
          <p class="date">This report was generated by HealthFirst on ${new Date().toLocaleDateString()} at ${new Date().toLocaleTimeString()}</p>
        </div>
      </body>
      </html>
    `;

    // Create and download the file
    const blob = new Blob([htmlContent], { type: 'text/html' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `healthfirst-report-${new Date().toISOString().split('T')[0]}.html`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  };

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
          <h1 className="text-3xl font-bold">Download Medical History</h1>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="h-6 w-6" />
              Generate Medical Report
            </CardTitle>
            <CardDescription>
              Select the sections you want to include in your medical report. 
              The report will be downloaded as an HTML file that you can print or save as PDF.
            </CardDescription>
          </CardHeader>
          
          <CardContent className="space-y-6">
            <div className="space-y-4">
              <h3 className="font-medium">Select sections to include:</h3>
              {sections.map((section) => {
                const Icon = section.icon;
                return (
                  <div key={section.key} className="flex items-center space-x-3 p-3 border rounded-lg">
                    <Checkbox
                      id={section.key}
                      checked={selectedSections[section.key as keyof typeof selectedSections]}
                      onCheckedChange={(checked) => handleSectionChange(section.key, checked as boolean)}
                    />
                    <div className="flex items-center gap-3 flex-1">
                      <Icon className="h-5 w-5 text-muted-foreground" />
                      <div>
                        <label htmlFor={section.key} className="font-medium cursor-pointer">
                          {section.title}
                        </label>
                        <p className="text-sm text-muted-foreground">{section.description}</p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="pt-6 border-t">
              <Button 
                onClick={generateReport} 
                disabled={isGenerating || !Object.values(selectedSections).some(Boolean)}
                className="w-full"
                size="lg"
              >
                <DownloadIcon className="h-5 w-5 mr-2" />
                {isGenerating ? 'Generating Report...' : 'Generate & Download Report'}
              </Button>
              
              {!Object.values(selectedSections).some(Boolean) && (
                <p className="text-sm text-muted-foreground text-center mt-2">
                  Please select at least one section to include in your report.
                </p>
              )}
            </div>

            <div className="bg-muted/50 p-4 rounded-lg">
              <h4 className="font-medium mb-2">About Your Report</h4>
              <ul className="text-sm text-muted-foreground space-y-1">
                <li>• The report will be generated as an HTML file</li>
                <li>• You can open it in any web browser to view or print</li>
                <li>• Use your browser's "Print to PDF" feature to save as PDF</li>
                <li>• All data is processed locally for your privacy</li>
              </ul>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Download;