import React, { useState } from 'react';
import Layout from '../components/Layout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Alert, AlertDescription } from '../components/ui/alert';
import { Key, CheckCircle, AlertCircle, Info } from 'lucide-react';
import { useToast } from '../hooks/use-toast';
import axios from 'axios';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const ApiSettings = () => {
  const { toast } = useToast();
  const [apiKey, setApiKey] = useState('');
  const [loading, setLoading] = useState(false);
  const [configured, setConfigured] = useState(false);

  const handleSaveApiKey = async () => {
    if (!apiKey.trim()) {
      toast({
        title: 'Error',
        description: 'Please enter Gemini API key',
        variant: 'destructive'
      });
      return;
    }

    setLoading(true);
    try {
      const response = await axios.post(`${API}/config/api-key`, {
        gemini_api_key: apiKey
      });

      if (response.data.status === 'success') {
        setConfigured(true);
        toast({
          title: 'Success',
          description: 'Gemini API key configured successfully',
        });
        
        // Store in localStorage to show configured state
        localStorage.setItem('gemini_api_configured', 'true');
      }
    } catch (error) {
      console.error('API key configuration error:', error);
      toast({
        title: 'Error',
        description: error.response?.data?.detail || 'Failed to configure API key',
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  React.useEffect(() => {
    const isConfigured = localStorage.getItem('gemini_api_configured');
    if (isConfigured === 'true') {
      setConfigured(true);
    }
  }, []);

  return (
    <Layout>
      <div className="max-w-3xl space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold text-white mb-2 flex items-center gap-3">
            <Key className="w-8 h-8" />
            API Configuration
          </h1>
          <p className="text-slate-400">Configure Gemini API key for MCP orchestration</p>
        </div>

        {/* Status Alert */}
        {configured && (
          <Alert className="bg-emerald-950/30 border-emerald-800/50">
            <CheckCircle className="h-4 w-4 text-emerald-400" />
            <AlertDescription className="text-emerald-300">
              Gemini API key is configured and ready to use
            </AlertDescription>
          </Alert>
        )}

        {/* Info Card */}
        <Card className="bg-cyan-950/20 border-cyan-800/50">
          <CardContent className="p-4">
            <div className="flex items-start gap-3">
              <Info className="w-5 h-5 text-cyan-400 mt-0.5" />
              <div className="text-sm text-cyan-200">
                <p className="font-semibold mb-2">Tentang Gemini API Key:</p>
                <ul className="space-y-1 list-disc list-inside">
                  <li>API key digunakan untuk orchestrasi MCP tools via Gemini AI</li>
                  <li>Model yang digunakan: <span className="font-mono">gemini-1.5-pro</span></li>
                  <li>API key harus memiliki akses ke Gemini API</li>
                  <li>Dapatkan API key di: <a href="https://makersuite.google.com/app/apikey" target="_blank" rel="noopener noreferrer" className="text-cyan-400 underline hover:text-cyan-300">Google AI Studio</a></li>
                </ul>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* API Key Configuration */}
        <Card className="bg-slate-900/50 backdrop-blur-sm border-slate-800">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-2">
              <Key className="w-5 h-5" />
              Gemini API Key
            </CardTitle>
            <CardDescription className="text-slate-400">
              Enter your Gemini API key to enable automated penetration testing
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="apiKey" className="text-slate-300">
                API Key
              </Label>
              <Input
                id="apiKey"
                type="password"
                placeholder="Enter your Gemini API key"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                className="bg-slate-800/50 border-slate-700 text-white placeholder:text-slate-500 focus:border-cyan-500 font-mono"
              />
              <p className="text-xs text-slate-500">
                API key akan disimpan secara aman di backend server
              </p>
            </div>

            <Button
              onClick={handleSaveApiKey}
              disabled={loading || !apiKey.trim()}
              className="bg-gradient-to-r from-cyan-600 to-teal-600 hover:from-cyan-500 hover:to-teal-500 text-white font-medium transition-all duration-300 disabled:opacity-50"
            >
              {loading ? 'Configuring...' : configured ? 'Update API Key' : 'Save API Key'}
            </Button>
          </CardContent>
        </Card>

        {/* MCP Servers Status */}
        <Card className="bg-slate-900/50 backdrop-blur-sm border-slate-800">
          <CardHeader>
            <CardTitle className="text-white">MCP Servers Status</CardTitle>
            <CardDescription className="text-slate-400">
              Status of security testing tools MCP servers
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {['httpx', 'katana', 'nuclei', 'nmap', 'sqlmap', 'nikto'].map((server) => (
                <div
                  key={server}
                  className="flex items-center justify-between p-3 bg-slate-800/50 rounded-lg border border-slate-700"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse"></div>
                    <span className="text-white font-medium">{server.toUpperCase()}</span>
                  </div>
                  <span className="text-xs px-2 py-1 bg-emerald-950/50 text-emerald-400 border border-emerald-800 rounded">
                    Ready
                  </span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Docker Info */}
        <Alert className="bg-slate-800/50 border-slate-700">
          <AlertCircle className="h-4 w-4 text-slate-400" />
          <AlertDescription className="text-slate-400">
            <p className="font-semibold mb-1">MCP Servers via Docker</p>
            <p className="text-sm">
              Setiap tool security (httpx, nmap, nuclei, etc) berjalan di Docker container terpisah sebagai MCP server.
              Gemini AI akan mengorkestrasikan tools ini untuk melakukan penetration testing otomatis.
            </p>
          </AlertDescription>
        </Alert>
      </div>
    </Layout>
  );
};

export default ApiSettings;
