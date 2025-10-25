import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Textarea } from '../components/ui/textarea';
import { Alert, AlertDescription } from '../components/ui/alert';
import { Checkbox } from '../components/ui/checkbox';
import { templatesAPI, jobsAPI } from '../services/api';
import { Play, Target, Zap, Settings, AlertTriangle, Clock, FileText, ChevronDown, ChevronUp } from 'lucide-react';
import { useToast } from '../hooks/use-toast';

const CreateScan = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [templates, setTemplates] = useState([]);
  const [target, setTarget] = useState('');
  const [mode, setMode] = useState('fast');
  const [selectedTemplate, setSelectedTemplate] = useState(null);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [legalAccepted, setLegalAccepted] = useState(false);
  const [customFlags, setCustomFlags] = useState('');
  const [excludePaths, setExcludePaths] = useState('');
  const [maxDuration, setMaxDuration] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  
  useEffect(() => {
    loadTemplates();
  }, []);

  const loadTemplates = async () => {
    try {
      const data = await templatesAPI.list();
      setTemplates(data);
      // Set default template based on mode
      const defaultTemplate = data.find(t => t.mode === mode);
      setSelectedTemplate(defaultTemplate);
    } catch (error) {
      console.error('Error loading templates:', error);
      toast({
        title: 'Error',
        description: 'Failed to load templates',
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };
  
  const handleModeChange = (newMode) => {
    setMode(newMode);
    const template = templates.find(t => t.mode === newMode);
    setSelectedTemplate(template);
  };

  const handleStartScan = async () => {
    if (!target) {
      toast({
        title: 'Error',
        description: 'Please enter a target domain',
        variant: 'destructive'
      });
      return;
    }

    if (!legalAccepted) {
      toast({
        title: 'Legal Attestation Required',
        description: 'You must accept legal responsibility before starting a scan',
        variant: 'destructive'
      });
      return;
    }

    if (!selectedTemplate) {
      toast({
        title: 'Error',
        description: 'Please select a template',
        variant: 'destructive'
      });
      return;
    }

    setSubmitting(true);
    
    try {
      const jobData = {
        target: target,
        mode: mode,
        template_id: selectedTemplate.id,
        legal_accepted: legalAccepted,
        config: {
          custom_flags: customFlags || null,
          exclude_paths: excludePaths ? excludePaths.split(',').map(p => p.trim()) : null,
          max_duration: maxDuration ? parseInt(maxDuration) : 4
        }
      };

      const job = await jobsAPI.create(jobData);
      
      toast({
        title: 'Scan Started',
        description: `Job ${job.id} has been created and queued`,
      });
      
      setTimeout(() => {
        navigate(`/job/${job.id}`);
      }, 1500);
    } catch (error) {
      console.error('Error creating job:', error);
      toast({
        title: 'Error',
        description: error.response?.data?.detail || 'Failed to create scan job',
        variant: 'destructive'
      });
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <Layout>
        <div className="flex items-center justify-center h-64">
          <div className="text-white">Loading...</div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="max-w-4xl space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold text-white mb-2">Create New Scan</h1>
          <p className="text-slate-400">Configure and launch a penetration testing job</p>
        </div>

        {/* Main Form */}
        <Card className="bg-slate-900/50 backdrop-blur-sm border-slate-800">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-2">
              <Target className="w-5 h-5" />
              Target Configuration
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Target Input */}
            <div className="space-y-2">
              <Label htmlFor="target" className="text-slate-300 flex items-center gap-2">
                <Target className="w-4 h-4" />
                Target Domain/IP
              </Label>
              <Input
                id="target"
                type="text"
                placeholder="example.com or 192.168.1.1"
                value={target}
                onChange={(e) => setTarget(e.target.value)}
                className="bg-slate-800/50 border-slate-700 text-white placeholder:text-slate-500 focus:border-cyan-500 focus:ring-cyan-500/20"
              />
              <p className="text-xs text-slate-500">Enter the domain name or IP address you have authorization to test</p>
            </div>

            {/* Mode Selection */}
            <div className="space-y-3">
              <Label className="text-slate-300 flex items-center gap-2">
                <Zap className="w-4 h-4" />
                Scan Mode
              </Label>
              <div className="grid grid-cols-2 gap-4">
                <button
                  onClick={() => handleModeChange('fast')}
                  className={`p-6 rounded-lg border-2 transition-all duration-300 text-left ${
                    mode === 'fast'
                      ? 'border-cyan-500 bg-cyan-950/30 shadow-lg shadow-cyan-900/30'
                      : 'border-slate-700 bg-slate-800/30 hover:border-slate-600'
                  }`}
                >
                  <div className="flex items-center gap-2 mb-2">
                    <Zap className="w-5 h-5 text-cyan-400" />
                    <h3 className="font-bold text-white">Fast Scan</h3>
                  </div>
                  <p className="text-sm text-slate-400 mb-3">
                    Quick surface reconnaissance with minimal intrusion
                  </p>
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <Clock className="w-3 h-3" />
                    <span>15-30 minutes</span>
                  </div>
                </button>

                <button
                  onClick={() => handleModeChange('deep')}
                  className={`p-6 rounded-lg border-2 transition-all duration-300 text-left ${
                    mode === 'deep'
                      ? 'border-cyan-500 bg-cyan-950/30 shadow-lg shadow-cyan-900/30'
                      : 'border-slate-700 bg-slate-800/30 hover:border-slate-600'
                  }`}
                >
                  <div className="flex items-center gap-2 mb-2">
                    <Settings className="w-5 h-5 text-orange-400" />
                    <h3 className="font-bold text-white">Deep Scan</h3>
                  </div>
                  <p className="text-sm text-slate-400 mb-3">
                    Comprehensive testing with exploitation attempts
                  </p>
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <Clock className="w-3 h-3" />
                    <span>2-4 hours</span>
                  </div>
                </button>
              </div>
            </div>

            {/* Template Preview */}
            {selectedTemplate && (
              <div className="p-4 bg-slate-800/50 rounded-lg border border-slate-700">
                <h4 className="text-sm font-semibold text-white mb-2 flex items-center gap-2">
                  <FileText className="w-4 h-4" />
                  Template: {selectedTemplate.name}
                </h4>
                <p className="text-sm text-slate-400 mb-3">{selectedTemplate.description}</p>
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-slate-500">Tools:</span>
                    <div className="flex flex-wrap gap-2">
                      {selectedTemplate.tools.map((tool) => (
                        <span key={tool} className="px-2 py-1 bg-slate-700 rounded text-xs text-slate-300">
                          {tool}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 text-xs">
                    <Clock className="w-3 h-3 text-slate-500" />
                    <span className="text-slate-400">Estimated: {selectedTemplate.estimatedDuration}</span>
                  </div>
                </div>
              </div>
            )}

            {/* Advanced Options */}
            <div>
              <button
                onClick={() => setShowAdvanced(!showAdvanced)}
                className="flex items-center gap-2 text-cyan-400 hover:text-cyan-300 transition-colors"
              >
                {showAdvanced ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                <span className="text-sm font-medium">Advanced Options</span>
              </button>

              {showAdvanced && (
                <div className="mt-4 space-y-4 p-4 bg-slate-800/30 rounded-lg border border-slate-700">
                  <div className="space-y-2">
                    <Label htmlFor="customFlags" className="text-slate-300 text-sm">Custom Flags</Label>
                    <Textarea
                      id="customFlags"
                      placeholder="--threads 10 --timeout 30"
                      value={customFlags}
                      onChange={(e) => setCustomFlags(e.target.value)}
                      className="bg-slate-800/50 border-slate-700 text-white placeholder:text-slate-500 focus:border-cyan-500 h-20"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="excludePaths" className="text-slate-300 text-sm">Exclude Paths</Label>
                    <Input
                      id="excludePaths"
                      placeholder="/admin, /logout"
                      value={excludePaths}
                      onChange={(e) => setExcludePaths(e.target.value)}
                      className="bg-slate-800/50 border-slate-700 text-white placeholder:text-slate-500 focus:border-cyan-500"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="maxDuration" className="text-slate-300 text-sm">Max Duration (hours)</Label>
                    <Input
                      id="maxDuration"
                      type="number"
                      placeholder="4"
                      value={maxDuration}
                      onChange={(e) => setMaxDuration(e.target.value)}
                      className="bg-slate-800/50 border-slate-700 text-white placeholder:text-slate-500 focus:border-cyan-500"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Legal Attestation */}
            <Alert className="bg-orange-950/30 border-orange-800/50">
              <AlertTriangle className="h-4 w-4 text-orange-400" />
              <AlertDescription className="text-orange-300">
                <div className="space-y-3">
                  <p className="font-semibold">Legal Responsibility & Authorization</p>
                  <p className="text-sm">
                    By proceeding, you confirm that you have explicit written authorization to perform
                    security testing on the specified target. Unauthorized testing is illegal and may
                    result in criminal prosecution.
                  </p>
                  <div className="flex items-start gap-3 pt-2">
                    <Checkbox
                      id="legal"
                      checked={legalAccepted}
                      onCheckedChange={setLegalAccepted}
                      className="mt-1 border-orange-700 data-[state=checked]:bg-orange-600"
                    />
                    <label htmlFor="legal" className="text-sm cursor-pointer">
                      I have proper authorization and accept full legal responsibility for this security assessment
                    </label>
                  </div>
                </div>
              </AlertDescription>
            </Alert>
          </CardContent>
        </Card>

        {/* Action Buttons */}
        <div className="flex items-center gap-4">
          <Button
            onClick={handleStartScan}
            disabled={!legalAccepted || !target || submitting}
            className="bg-gradient-to-r from-cyan-600 to-teal-600 hover:from-cyan-500 hover:to-teal-500 text-white font-medium px-8 py-6 text-lg transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Play className="w-5 h-5 mr-2" />
            {submitting ? 'Starting...' : 'Start Scan'}
          </Button>
          <Button
            variant="outline"
            onClick={() => navigate('/dashboard')}
            className="border-slate-700 text-slate-300 hover:bg-slate-800 hover:text-white px-8 py-6"
          >
            Cancel
          </Button>
        </div>
      </div>
    </Layout>
  );
};

export default CreateScan;
