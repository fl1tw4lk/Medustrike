import React, { useState } from 'react';
import Layout from '../components/Layout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Textarea } from '../components/ui/textarea';
import { mockTemplates } from '../mock';
import { Settings as SettingsIcon, Code, Zap, Plus, Edit, Trash2, Save } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { useToast } from '../hooks/use-toast';

const Settings = () => {
  const { toast } = useToast();
  const [templates, setTemplates] = useState(mockTemplates);
  const [selectedTemplate, setSelectedTemplate] = useState(null);

  const handleSave = () => {
    toast({
      title: 'Settings Saved',
      description: 'Your configuration has been updated successfully',
    });
  };

  return (
    <Layout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold text-white mb-2 flex items-center gap-3">
            <SettingsIcon className="w-8 h-8" />
            Settings
          </h1>
          <p className="text-slate-400">Configure templates and system preferences</p>
        </div>

        <Tabs defaultValue="templates" className="w-full">
          <TabsList className="bg-slate-900/50 border border-slate-800">
            <TabsTrigger value="templates" className="data-[state=active]:bg-slate-800">Templates</TabsTrigger>
            <TabsTrigger value="general" className="data-[state=active]:bg-slate-800">General</TabsTrigger>
            <TabsTrigger value="security" className="data-[state=active]:bg-slate-800">Security</TabsTrigger>
          </TabsList>

          {/* Templates Tab */}
          <TabsContent value="templates" className="space-y-4 mt-6">
            <Card className="bg-slate-900/50 backdrop-blur-sm border-slate-800">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-white flex items-center gap-2">
                      <Code className="w-5 h-5" />
                      Scan Templates
                    </CardTitle>
                    <CardDescription className="text-slate-400 mt-1">
                      Manage predefined scan configurations
                    </CardDescription>
                  </div>
                  <Button className="bg-gradient-to-r from-cyan-600 to-teal-600 hover:from-cyan-500 hover:to-teal-500 text-white">
                    <Plus className="w-4 h-4 mr-2" />
                    New Template
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {templates.map((template) => (
                    <div
                      key={template.id}
                      className="p-4 bg-slate-800/50 rounded-lg border border-slate-700 hover:border-cyan-700 transition-colors"
                    >
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex-1">
                          <div className="flex items-center gap-3 mb-2">
                            <h3 className="text-lg font-semibold text-white">{template.name}</h3>
                            <span className="text-xs px-2 py-1 bg-slate-700 rounded text-slate-300 uppercase">
                              {template.mode}
                            </span>
                          </div>
                          <p className="text-sm text-slate-400 mb-3">{template.description}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            className="border-slate-700 text-slate-300 hover:bg-slate-800"
                          >
                            <Edit className="w-4 h-4" />
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            className="border-red-700 text-red-300 hover:bg-red-950/50"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>

                      <div className="space-y-2">
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-slate-500">Tools:</span>
                          <div className="flex flex-wrap gap-2">
                            {template.tools.map((tool) => (
                              <span key={tool} className="px-2 py-1 bg-slate-700 rounded text-xs text-slate-300">
                                {tool}
                              </span>
                            ))}
                          </div>
                        </div>
                        <div className="text-xs text-slate-500">
                          <span>Duration: </span>
                          <span className="text-slate-400">{template.estimatedDuration}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* General Tab */}
          <TabsContent value="general" className="space-y-4 mt-6">
            <Card className="bg-slate-900/50 backdrop-blur-sm border-slate-800">
              <CardHeader>
                <CardTitle className="text-white">General Settings</CardTitle>
                <CardDescription className="text-slate-400">
                  Configure global application settings
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-2">
                  <Label htmlFor="maxConcurrent" className="text-slate-300">Max Concurrent Jobs</Label>
                  <Input
                    id="maxConcurrent"
                    type="number"
                    defaultValue="5"
                    className="bg-slate-800/50 border-slate-700 text-white focus:border-cyan-500"
                  />
                  <p className="text-xs text-slate-500">Maximum number of scans that can run simultaneously</p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="defaultTimeout" className="text-slate-300">Default Timeout (hours)</Label>
                  <Input
                    id="defaultTimeout"
                    type="number"
                    defaultValue="4"
                    className="bg-slate-800/50 border-slate-700 text-white focus:border-cyan-500"
                  />
                  <p className="text-xs text-slate-500">Default maximum duration for scans</p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="webhookUrl" className="text-slate-300">Webhook URL</Label>
                  <Input
                    id="webhookUrl"
                    type="url"
                    placeholder="https://your-webhook.com/endpoint"
                    className="bg-slate-800/50 border-slate-700 text-white placeholder:text-slate-500 focus:border-cyan-500"
                  />
                  <p className="text-xs text-slate-500">Receive notifications when scans complete</p>
                </div>

                <Button
                  onClick={handleSave}
                  className="bg-gradient-to-r from-cyan-600 to-teal-600 hover:from-cyan-500 hover:to-teal-500 text-white"
                >
                  <Save className="w-4 h-4 mr-2" />
                  Save Changes
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Security Tab */}
          <TabsContent value="security" className="space-y-4 mt-6">
            <Card className="bg-slate-900/50 backdrop-blur-sm border-slate-800">
              <CardHeader>
                <CardTitle className="text-white">Security Settings</CardTitle>
                <CardDescription className="text-slate-400">
                  Manage allowlist, denylist, and access controls
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-2">
                  <Label htmlFor="allowlist" className="text-slate-300">Allowlist (Allowed Targets)</Label>
                  <Textarea
                    id="allowlist"
                    placeholder="example.com
testsite.org
192.168.1.0/24"
                    className="bg-slate-800/50 border-slate-700 text-white placeholder:text-slate-500 focus:border-cyan-500 h-32 font-mono text-sm"
                  />
                  <p className="text-xs text-slate-500">One target per line. Only these targets can be scanned.</p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="denylist" className="text-slate-300">Denylist (Blocked Targets)</Label>
                  <Textarea
                    id="denylist"
                    placeholder="production.com
live-app.net"
                    className="bg-slate-800/50 border-slate-700 text-white placeholder:text-slate-500 focus:border-cyan-500 h-32 font-mono text-sm"
                  />
                  <p className="text-xs text-slate-500">One target per line. These targets will always be blocked.</p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="rateLimit" className="text-slate-300">Rate Limit (requests/sec)</Label>
                  <Input
                    id="rateLimit"
                    type="number"
                    defaultValue="100"
                    className="bg-slate-800/50 border-slate-700 text-white focus:border-cyan-500"
                  />
                  <p className="text-xs text-slate-500">Maximum requests per second during scans</p>
                </div>

                <Button
                  onClick={handleSave}
                  className="bg-gradient-to-r from-cyan-600 to-teal-600 hover:from-cyan-500 hover:to-teal-500 text-white"
                >
                  <Save className="w-4 h-4 mr-2" />
                  Save Changes
                </Button>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </Layout>
  );
};

export default Settings;
