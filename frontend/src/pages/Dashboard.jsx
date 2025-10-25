import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { statsAPI, jobsAPI } from '../services/api';
import { Activity, CheckCircle, AlertTriangle, Clock, Target, TrendingUp, Play, History, Settings, FileText } from 'lucide-react';
import Layout from '../components/Layout';

const Dashboard = () => {
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      const [statsData, jobsData] = await Promise.all([
        statsAPI.getDashboard(),
        jobsAPI.list(null, 10)
      ]);
      setStats(statsData);
      setJobs(jobsData);
    } catch (error) {
      console.error('Error loading dashboard:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <Layout>
        <div className=\"flex items-center justify-center h-64\">
          <div className=\"text-white\">Loading...</div>
        </div>
      </Layout>
    );
  }

  const statsCards = stats ? [
    { 
      title: 'Running Jobs', 
      value: stats.running_jobs, 
      icon: Activity, 
      color: 'from-cyan-500 to-teal-500',
      bgColor: 'bg-cyan-950/30 border-cyan-800/50'
    },
    { 
      title: 'Completed Today', 
      value: stats.completed_today, 
      icon: CheckCircle, 
      color: 'from-emerald-500 to-green-500',
      bgColor: 'bg-emerald-950/30 border-emerald-800/50'
    },
    { 
      title: 'High Severity Open', 
      value: stats.high_severity_open, 
      icon: AlertTriangle, 
      color: 'from-red-500 to-orange-500',
      bgColor: 'bg-red-950/30 border-red-800/50'
    },
    { 
      title: 'Avg Duration', 
      value: stats.average_duration, 
      icon: Clock, 
      color: 'from-blue-500 to-indigo-500',
      bgColor: 'bg-blue-950/30 border-blue-800/50'
    }
  ] : [];

  const quickActions = [
    { title: 'New Scan', icon: Play, action: () => navigate('/create-scan'), color: 'from-cyan-600 to-teal-600' },
    { title: 'History', icon: History, action: () => navigate('/history'), color: 'from-slate-600 to-slate-700' },
    { title: 'Reports', icon: FileText, action: () => navigate('/history'), color: 'from-slate-600 to-slate-700' },
    { title: 'Settings', icon: Settings, action: () => navigate('/settings'), color: 'from-slate-600 to-slate-700' }
  ];

  const getSeverityColor = (severity) => {
    const colors = {
      high: 'text-red-400',
      medium: 'text-orange-400',
      low: 'text-yellow-400',
      info: 'text-slate-400'
    };
    return colors[severity] || 'text-slate-400';
  };

  const getStatusBadge = (status) => {
    const styles = {
      running: 'bg-cyan-950/50 text-cyan-400 border-cyan-800',
      completed: 'bg-emerald-950/50 text-emerald-400 border-emerald-800',
      failed: 'bg-red-950/50 text-red-400 border-red-800'
    };
    return (
      <span className={`px-2 py-1 rounded text-xs border ${styles[status]}`}>
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </span>
    );
  };

  return (
    <Layout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold text-white mb-2">Dashboard</h1>
          <p className="text-slate-400">Overview of your penetration testing operations</p>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {statsCards.map((stat, index) => {
            const Icon = stat.icon;
            return (
              <Card key={index} className={`${stat.bgColor} backdrop-blur-sm border transition-all duration-300 hover:scale-105`}>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-slate-400 mb-1">{stat.title}</p>
                      <p className="text-3xl font-bold text-white">{stat.value}</p>
                    </div>
                    <div className={`p-3 bg-gradient-to-br ${stat.color} rounded-lg`}>
                      <Icon className="w-6 h-6 text-white" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Quick Actions */}
        <Card className="bg-slate-900/50 backdrop-blur-sm border-slate-800">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-2">
              <Target className="w-5 h-5" />
              Quick Actions
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {quickActions.map((action, index) => {
                const Icon = action.icon;
                return (
                  <Button
                    key={index}
                    onClick={action.action}
                    className={`h-24 flex flex-col gap-2 bg-gradient-to-br ${action.color} hover:opacity-90 text-white transition-all duration-300 hover:scale-105`}
                  >
                    <Icon className="w-6 h-6" />
                    <span>{action.title}</span>
                  </Button>
                );
              })}
            </div>
          </CardContent>
        </Card>

        {/* Recent Jobs */}
        <Card className="bg-slate-900/50 backdrop-blur-sm border-slate-800">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-white flex items-center gap-2">
                  <TrendingUp className="w-5 h-5" />
                  Recent Jobs
                </CardTitle>
                <CardDescription className="text-slate-400 mt-1">
                  Latest scanning activities
                </CardDescription>
              </div>
              <Button
                variant="outline"
                onClick={() => navigate('/history')}
                className="border-slate-700 text-slate-300 hover:bg-slate-800 hover:text-white"
              >
                View All
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {mockJobs.map((job) => (
                <div
                  key={job.id}
                  className="p-4 bg-slate-800/50 rounded-lg border border-slate-700 hover:border-cyan-700 transition-all duration-300 cursor-pointer"
                  onClick={() => navigate(`/job/${job.id}`)}
                >
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-3">
                      <Target className="w-4 h-4 text-cyan-400" />
                      <span className="font-medium text-white">{job.target}</span>
                      <span className="text-xs px-2 py-1 bg-slate-700 rounded text-slate-300">
                        {job.mode.toUpperCase()}
                      </span>
                    </div>
                    {getStatusBadge(job.status)}
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-4 text-slate-400">
                      <span>Started: {new Date(job.startedAt).toLocaleString()}</span>
                      <span>Duration: {job.duration}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      {job.findings.high > 0 && (
                        <span className={getSeverityColor('high')}>
                          H: {job.findings.high}
                        </span>
                      )}
                      {job.findings.medium > 0 && (
                        <span className={getSeverityColor('medium')}>
                          M: {job.findings.medium}
                        </span>
                      )}
                      {job.findings.low > 0 && (
                        <span className={getSeverityColor('low')}>
                          L: {job.findings.low}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
};

export default Dashboard;
