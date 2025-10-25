import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Badge } from '../components/ui/badge';
import { mockJobs } from '../mock';
import { History as HistoryIcon, Search, Filter, Download, Trash2, RefreshCw, Target, Clock, User } from 'lucide-react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/table';

const History = () => {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');

  const filteredJobs = mockJobs.filter(job => {
    const matchesSearch = job.target.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = filterStatus === 'all' || job.status === filterStatus;
    return matchesSearch && matchesStatus;
  });

  const getStatusBadge = (status) => {
    const styles = {
      running: 'bg-cyan-950/50 text-cyan-400 border-cyan-800',
      completed: 'bg-emerald-950/50 text-emerald-400 border-emerald-800',
      failed: 'bg-red-950/50 text-red-400 border-red-800'
    };
    return (
      <Badge className={`${styles[status]} border`}>
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </Badge>
    );
  };

  const getSeverityColor = (severity, count) => {
    if (count === 0) return 'text-slate-600';
    const colors = {
      high: 'text-red-400 font-semibold',
      medium: 'text-orange-400',
      low: 'text-yellow-400'
    };
    return colors[severity] || 'text-slate-400';
  };

  return (
    <Layout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-white mb-2 flex items-center gap-3">
              <HistoryIcon className="w-8 h-8" />
              Scan History
            </h1>
            <p className="text-slate-400">View and manage all penetration testing jobs</p>
          </div>
          <Button
            onClick={() => navigate('/create-scan')}
            className="bg-gradient-to-r from-cyan-600 to-teal-600 hover:from-cyan-500 hover:to-teal-500 text-white"
          >
            New Scan
          </Button>
        </div>

        {/* Filters */}
        <Card className="bg-slate-900/50 backdrop-blur-sm border-slate-800">
          <CardContent className="p-4">
            <div className="flex items-center gap-4">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-slate-500" />
                <Input
                  type="text"
                  placeholder="Search by target..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 bg-slate-800/50 border-slate-700 text-white placeholder:text-slate-500 focus:border-cyan-500"
                />
              </div>
              <div className="flex items-center gap-2">
                <Filter className="w-4 h-4 text-slate-400" />
                <select
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value)}
                  className="px-4 py-2 bg-slate-800 border border-slate-700 rounded-md text-sm text-slate-300 focus:border-cyan-500 focus:outline-none"
                >
                  <option value="all">All Status</option>
                  <option value="running">Running</option>
                  <option value="completed">Completed</option>
                  <option value="failed">Failed</option>
                </select>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Jobs Table */}
        <Card className="bg-slate-900/50 backdrop-blur-sm border-slate-800">
          <CardHeader>
            <CardTitle className="text-white">Jobs ({filteredJobs.length})</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="rounded-lg border border-slate-800 overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow className="bg-slate-800/50 border-slate-700 hover:bg-slate-800/50">
                    <TableHead className="text-slate-300 font-semibold">Job ID</TableHead>
                    <TableHead className="text-slate-300 font-semibold">Target</TableHead>
                    <TableHead className="text-slate-300 font-semibold">Mode</TableHead>
                    <TableHead className="text-slate-300 font-semibold">Status</TableHead>
                    <TableHead className="text-slate-300 font-semibold">Started</TableHead>
                    <TableHead className="text-slate-300 font-semibold">Duration</TableHead>
                    <TableHead className="text-slate-300 font-semibold">Findings</TableHead>
                    <TableHead className="text-slate-300 font-semibold">Owner</TableHead>
                    <TableHead className="text-slate-300 font-semibold">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredJobs.map((job) => (
                    <TableRow
                      key={job.id}
                      className="border-slate-800 hover:bg-slate-800/30 cursor-pointer transition-colors"
                      onClick={() => navigate(`/job/${job.id}`)}
                    >
                      <TableCell className="font-mono text-sm text-cyan-400">{job.id}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Target className="w-4 h-4 text-slate-500" />
                          <span className="text-white font-medium">{job.target}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <span className="text-xs px-2 py-1 bg-slate-700 rounded text-slate-300 uppercase">
                          {job.mode}
                        </span>
                      </TableCell>
                      <TableCell>{getStatusBadge(job.status)}</TableCell>
                      <TableCell className="text-slate-400 text-sm">
                        {new Date(job.startedAt).toLocaleDateString()}
                        <br />
                        <span className="text-xs">{new Date(job.startedAt).toLocaleTimeString()}</span>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1 text-slate-400">
                          <Clock className="w-3 h-3" />
                          <span className="text-sm">{job.duration}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-3 text-sm">
                          <span className={getSeverityColor('high', job.findings.high)}>
                            H: {job.findings.high}
                          </span>
                          <span className={getSeverityColor('medium', job.findings.medium)}>
                            M: {job.findings.medium}
                          </span>
                          <span className={getSeverityColor('low', job.findings.low)}>
                            L: {job.findings.low}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1 text-slate-400">
                          <User className="w-3 h-3" />
                          <span className="text-sm">{job.owner}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                          <Button
                            size="sm"
                            variant="outline"
                            className="border-slate-700 text-slate-300 hover:bg-slate-800"
                            onClick={() => navigate(`/report/${job.id}`)}
                          >
                            Report
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            className="border-slate-700 text-slate-300 hover:bg-slate-800 p-2"
                          >
                            <RefreshCw className="w-4 h-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            {filteredJobs.length === 0 && (
              <div className="text-center py-12">
                <HistoryIcon className="w-12 h-12 text-slate-600 mx-auto mb-4" />
                <p className="text-slate-400">No jobs found</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
};

export default History;
