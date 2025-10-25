import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { mockPipeline, mockLogs } from '../mock';
import { Activity, CheckCircle, XCircle, Clock, AlertCircle, Download, Pause, Square, Target, Terminal, Filter } from 'lucide-react';
import { Progress } from '../components/ui/progress';

const JobMonitor = () => {
  const { jobId } = useParams();
  const navigate = useNavigate();
  const [currentStep, setCurrentStep] = useState(3);
  const [logs, setLogs] = useState(mockLogs);
  const [selectedTool, setSelectedTool] = useState('all');

  const job = {
    id: jobId,
    target: 'app.example.com',
    mode: 'deep',
    status: 'running',
    startedAt: new Date().toISOString(),
    owner: 'admin'
  };

  const tools = ['all', ...new Set(mockLogs.map(log => log.tool))];
  const filteredLogs = selectedTool === 'all' ? logs : logs.filter(log => log.tool === selectedTool);

  const getStepStatus = (index) => {
    if (index < currentStep) return 'completed';
    if (index === currentStep) return 'running';
    return 'pending';
  };

  const getStepIcon = (status) => {
    if (status === 'completed') return <CheckCircle className="w-5 h-5 text-emerald-400" />;
    if (status === 'running') return <Activity className="w-5 h-5 text-cyan-400 animate-pulse" />;
    return <Clock className="w-5 h-5 text-slate-600" />;
  };

  const getLevelColor = (level) => {
    const colors = {
      info: 'text-slate-400',
      success: 'text-emerald-400',
      warning: 'text-orange-400',
      error: 'text-red-400'
    };
    return colors[level] || 'text-slate-400';
  };

  const progress = ((currentStep + 1) / mockPipeline.length) * 100;

  return (
    <Layout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-white mb-2">Job Monitor</h1>
            <div className="flex items-center gap-3 text-slate-400">
              <Target className="w-4 h-4" />
              <span>{job.target}</span>
              <span className="text-slate-600">•</span>
              <span className="text-xs px-2 py-1 bg-slate-700 rounded">{job.mode.toUpperCase()}</span>
              <span className="text-slate-600">•</span>
              <span>Started: {new Date(job.startedAt).toLocaleString()}</span>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              className="border-slate-700 text-slate-300 hover:bg-slate-800 hover:text-white"
            >
              <Download className="w-4 h-4 mr-2" />
              Export Logs
            </Button>
            <Button
              variant="outline"
              className="border-orange-700 text-orange-300 hover:bg-orange-950/50 hover:text-orange-400"
            >
              <Pause className="w-4 h-4 mr-2" />
              Pause
            </Button>
            <Button
              variant="outline"
              className="border-red-700 text-red-300 hover:bg-red-950/50 hover:text-red-400"
            >
              <Square className="w-4 h-4 mr-2" />
              Stop
            </Button>
          </div>
        </div>

        {/* Progress */}
        <Card className="bg-slate-900/50 backdrop-blur-sm border-slate-800">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-slate-300">Overall Progress</span>
              <span className="text-sm font-medium text-cyan-400">{Math.round(progress)}%</span>
            </div>
            <Progress value={progress} className="h-2 bg-slate-800" />
          </CardContent>
        </Card>

        {/* Pipeline */}
        <Card className="bg-slate-900/50 backdrop-blur-sm border-slate-800">
          <CardHeader>
            <CardTitle className="text-white">Pipeline Status</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
              {mockPipeline.map((step, index) => {
                const status = getStepStatus(index);
                return (
                  <div
                    key={index}
                    className={`p-4 rounded-lg border transition-all duration-300 ${
                      status === 'completed'
                        ? 'bg-emerald-950/30 border-emerald-800/50'
                        : status === 'running'
                        ? 'bg-cyan-950/30 border-cyan-800/50 shadow-lg shadow-cyan-900/30'
                        : 'bg-slate-800/30 border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      {getStepIcon(status)}
                      {status === 'completed' && (
                        <span className="text-xs text-slate-500">{step.duration}</span>
                      )}
                    </div>
                    <p className="text-sm font-medium text-white">{step.name}</p>
                    <p className="text-xs text-slate-400 mt-1 capitalize">{status}</p>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        {/* Logs */}
        <Card className="bg-slate-900/50 backdrop-blur-sm border-slate-800">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-white flex items-center gap-2">
                <Terminal className="w-5 h-5" />
                Live Logs
              </CardTitle>
              <div className="flex items-center gap-2">
                <Filter className="w-4 h-4 text-slate-400" />
                <select
                  value={selectedTool}
                  onChange={(e) => setSelectedTool(e.target.value)}
                  className="px-3 py-1 bg-slate-800 border border-slate-700 rounded text-sm text-slate-300 focus:border-cyan-500 focus:outline-none"
                >
                  {tools.map(tool => (
                    <option key={tool} value={tool}>
                      {tool === 'all' ? 'All Tools' : tool}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="bg-slate-950/50 rounded-lg p-4 max-h-96 overflow-y-auto font-mono text-sm">
              {filteredLogs.map((log, index) => (
                <div key={index} className="flex items-start gap-3 py-1 hover:bg-slate-800/30 px-2 rounded transition-colors">
                  <span className="text-slate-600 text-xs whitespace-nowrap">
                    {new Date(log.timestamp).toLocaleTimeString()}
                  </span>
                  <span className="px-2 py-0.5 bg-slate-800 rounded text-xs text-cyan-400 font-semibold">
                    {log.tool}
                  </span>
                  <span className={`flex-1 ${getLevelColor(log.level)}`}>
                    {log.message}
                  </span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Actions */}
        <div className="flex justify-end gap-3">
          <Button
            variant="outline"
            onClick={() => navigate('/dashboard')}
            className="border-slate-700 text-slate-300 hover:bg-slate-800 hover:text-white"
          >
            Back to Dashboard
          </Button>
          <Button
            onClick={() => navigate(`/report/${jobId}`)}
            className="bg-gradient-to-r from-cyan-600 to-teal-600 hover:from-cyan-500 hover:to-teal-500 text-white"
          >
            View Report
          </Button>
        </div>
      </div>
    </Layout>
  );
};

export default JobMonitor;
