import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { mockFindings } from '../mock';
import { FileText, AlertTriangle, ShieldAlert, Info, Download, Share, CheckCircle, XCircle, MessageSquare, ChevronRight, Code } from 'lucide-react';
import { Separator } from '../components/ui/separator';

const ReportViewer = () => {
  const { jobId } = useParams();
  const navigate = useNavigate();
  const [selectedFinding, setSelectedFinding] = useState(mockFindings[0]);

  const report = {
    id: jobId,
    target: 'app.example.com',
    date: new Date().toISOString(),
    duration: '2h 15m',
    status: 'completed',
    summary: {
      total: mockFindings.length,
      high: mockFindings.filter(f => f.severity === 'high').length,
      medium: mockFindings.filter(f => f.severity === 'medium').length,
      low: mockFindings.filter(f => f.severity === 'low').length,
      info: 0
    }
  };

  const getSeverityColor = (severity) => {
    const colors = {
      high: 'bg-red-950/50 text-red-400 border-red-800',
      medium: 'bg-orange-950/50 text-orange-400 border-orange-800',
      low: 'bg-yellow-950/50 text-yellow-400 border-yellow-800',
      info: 'bg-slate-800/50 text-slate-400 border-slate-700'
    };
    return colors[severity] || colors.info;
  };

  const getSeverityIcon = (severity) => {
    if (severity === 'high') return <ShieldAlert className="w-4 h-4" />;
    if (severity === 'medium') return <AlertTriangle className="w-4 h-4" />;
    return <Info className="w-4 h-4" />;
  };

  const groupedFindings = {
    high: mockFindings.filter(f => f.severity === 'high'),
    medium: mockFindings.filter(f => f.severity === 'medium'),
    low: mockFindings.filter(f => f.severity === 'low')
  };

  return (
    <Layout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-white mb-2">Security Assessment Report</h1>
            <div className="flex items-center gap-3 text-slate-400">
              <span>{report.target}</span>
              <span className="text-slate-600">•</span>
              <span>{new Date(report.date).toLocaleDateString()}</span>
              <span className="text-slate-600">•</span>
              <span>Duration: {report.duration}</span>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              className="border-slate-700 text-slate-300 hover:bg-slate-800 hover:text-white"
            >
              <Share className="w-4 h-4 mr-2" />
              Share
            </Button>
            <Button className="bg-gradient-to-r from-cyan-600 to-teal-600 hover:from-cyan-500 hover:to-teal-500 text-white">
              <Download className="w-4 h-4 mr-2" />
              Export PDF
            </Button>
          </div>
        </div>

        {/* Two Panel Layout - Burp Suite Style */}
        <div className="grid grid-cols-12 gap-6">
          {/* Left Panel - Navigation & Summary */}
          <div className="col-span-4 space-y-4">
            {/* Summary Card */}
            <Card className="bg-slate-900/50 backdrop-blur-sm border-slate-800">
              <CardHeader>
                <CardTitle className="text-white flex items-center gap-2">
                  <FileText className="w-5 h-5" />
                  Executive Summary
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="p-4 bg-red-950/30 border border-red-800/50 rounded-lg">
                  <p className="text-sm text-red-300">
                    Scan automated performed; {report.summary.high} critical findings requiring immediate attention.
                  </p>
                </div>

                {/* Risk Matrix */}
                <div className="space-y-2">
                  <h4 className="text-sm font-semibold text-slate-300">Risk Distribution</h4>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between p-3 bg-red-950/30 border border-red-800/50 rounded">
                      <div className="flex items-center gap-2">
                        <ShieldAlert className="w-4 h-4 text-red-400" />
                        <span className="text-sm text-slate-300">High</span>
                      </div>
                      <span className="text-lg font-bold text-red-400">{report.summary.high}</span>
                    </div>
                    <div className="flex items-center justify-between p-3 bg-orange-950/30 border border-orange-800/50 rounded">
                      <div className="flex items-center gap-2">
                        <AlertTriangle className="w-4 h-4 text-orange-400" />
                        <span className="text-sm text-slate-300">Medium</span>
                      </div>
                      <span className="text-lg font-bold text-orange-400">{report.summary.medium}</span>
                    </div>
                    <div className="flex items-center justify-between p-3 bg-yellow-950/30 border border-yellow-800/50 rounded">
                      <div className="flex items-center gap-2">
                        <Info className="w-4 h-4 text-yellow-400" />
                        <span className="text-sm text-slate-300">Low</span>
                      </div>
                      <span className="text-lg font-bold text-yellow-400">{report.summary.low}</span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Findings List */}
            <Card className="bg-slate-900/50 backdrop-blur-sm border-slate-800">
              <CardHeader>
                <CardTitle className="text-white text-sm">Findings ({mockFindings.length})</CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <div className="max-h-[600px] overflow-y-auto">
                  {Object.entries(groupedFindings).map(([severity, findings]) => (
                    findings.length > 0 && (
                      <div key={severity}>
                        <div className="px-4 py-2 bg-slate-800/50 border-y border-slate-700">
                          <span className="text-xs font-semibold uppercase text-slate-400">
                            {severity} Severity ({findings.length})
                          </span>
                        </div>
                        {findings.map((finding) => (
                          <button
                            key={finding.id}
                            onClick={() => setSelectedFinding(finding)}
                            className={`w-full text-left px-4 py-3 border-b border-slate-800 hover:bg-slate-800/30 transition-colors ${
                              selectedFinding?.id === finding.id ? 'bg-cyan-950/30 border-l-4 border-l-cyan-500' : ''
                            }`}
                          >
                            <div className="flex items-start gap-2">
                              {getSeverityIcon(finding.severity)}
                              <div className="flex-1 min-w-0">
                                <p className="text-sm font-medium text-white truncate">{finding.title}</p>
                                <p className="text-xs text-slate-400 mt-1">{finding.endpoints[0]}</p>
                              </div>
                              <ChevronRight className="w-4 h-4 text-slate-600" />
                            </div>
                          </button>
                        ))}
                      </div>
                    )
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Right Panel - Finding Details */}
          <div className="col-span-8">
            {selectedFinding ? (
              <Card className="bg-slate-900/50 backdrop-blur-sm border-slate-800">
                <CardHeader>
                  <div className="space-y-3">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <h2 className="text-2xl font-bold text-white mb-2">{selectedFinding.title}</h2>
                        <div className="flex items-center gap-3">
                          <Badge className={`${getSeverityColor(selectedFinding.severity)} border`}>
                            {selectedFinding.severity.toUpperCase()}
                          </Badge>
                          <span className="text-sm text-slate-400">CVSS: {selectedFinding.cvss}</span>
                          <span className="text-sm text-slate-400">•</span>
                          <span className="text-sm text-slate-400">
                            Detected: {new Date(selectedFinding.detectedAt).toLocaleString()}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Button size="sm" variant="outline" className="border-emerald-700 text-emerald-400 hover:bg-emerald-950/50">
                          <CheckCircle className="w-4 h-4 mr-2" />
                          Resolve
                        </Button>
                        <Button size="sm" variant="outline" className="border-slate-700 text-slate-300 hover:bg-slate-800">
                          <XCircle className="w-4 h-4 mr-2" />
                          False Positive
                        </Button>
                      </div>
                    </div>
                  </div>
                </CardHeader>

                <CardContent>
                  <Tabs defaultValue="details" className="w-full">
                    <TabsList className="bg-slate-800/50 border-slate-700">
                      <TabsTrigger value="details" className="data-[state=active]:bg-slate-700">Details</TabsTrigger>
                      <TabsTrigger value="evidence" className="data-[state=active]:bg-slate-700">Evidence</TabsTrigger>
                      <TabsTrigger value="remediation" className="data-[state=active]:bg-slate-700">Remediation</TabsTrigger>
                    </TabsList>

                    <TabsContent value="details" className="space-y-4 mt-4">
                      <div>
                        <h3 className="text-sm font-semibold text-slate-300 mb-2">Affected Endpoints</h3>
                        <div className="flex flex-wrap gap-2">
                          {selectedFinding.endpoints.map((endpoint, index) => (
                            <code key={index} className="px-3 py-1 bg-slate-800 border border-slate-700 rounded text-cyan-400 text-sm">
                              {endpoint}
                            </code>
                          ))}
                        </div>
                      </div>

                      <Separator className="bg-slate-700" />

                      <div>
                        <h3 className="text-sm font-semibold text-slate-300 mb-2">Description</h3>
                        <p className="text-slate-400 text-sm leading-relaxed">{selectedFinding.description}</p>
                      </div>

                      {selectedFinding.references && selectedFinding.references.length > 0 && (
                        <>
                          <Separator className="bg-slate-700" />
                          <div>
                            <h3 className="text-sm font-semibold text-slate-300 mb-2">References</h3>
                            <div className="space-y-1">
                              {selectedFinding.references.map((ref, index) => (
                                <a key={index} href="#" className="block text-sm text-cyan-400 hover:text-cyan-300 transition-colors">
                                  {ref}
                                </a>
                              ))}
                            </div>
                          </div>
                        </>
                      )}
                    </TabsContent>

                    <TabsContent value="evidence" className="space-y-4 mt-4">
                      <div>
                        <div className="flex items-center gap-2 mb-2">
                          <Code className="w-4 h-4 text-slate-400" />
                          <h3 className="text-sm font-semibold text-slate-300">Request</h3>
                        </div>
                        <div className="bg-slate-950/50 border border-slate-700 rounded-lg p-4 font-mono text-xs overflow-x-auto">
                          <pre className="text-slate-300 whitespace-pre-wrap">{selectedFinding.evidence.request}</pre>
                        </div>
                      </div>

                      <div>
                        <div className="flex items-center gap-2 mb-2">
                          <Code className="w-4 h-4 text-slate-400" />
                          <h3 className="text-sm font-semibold text-slate-300">Response</h3>
                        </div>
                        <div className="bg-slate-950/50 border border-slate-700 rounded-lg p-4 font-mono text-xs overflow-x-auto">
                          <pre className="text-slate-300 whitespace-pre-wrap">{selectedFinding.evidence.response}</pre>
                        </div>
                      </div>

                      <div className="p-3 bg-slate-800/50 rounded border border-slate-700">
                        <span className="text-xs text-slate-400">Detected by: </span>
                        <span className="text-sm text-cyan-400 font-semibold">{selectedFinding.evidence.tool}</span>
                      </div>
                    </TabsContent>

                    <TabsContent value="remediation" className="space-y-4 mt-4">
                      <div className="p-4 bg-orange-950/20 border border-orange-800/50 rounded-lg">
                        <h3 className="text-sm font-semibold text-orange-300 mb-3">Recommended Actions</h3>
                        <div className="space-y-2 text-sm text-slate-300">
                          {selectedFinding.remediation.split('\n').map((line, index) => (
                            line && <p key={index} className="leading-relaxed">{line}</p>
                          ))}
                        </div>
                      </div>
                    </TabsContent>
                  </Tabs>
                </CardContent>
              </Card>
            ) : (
              <Card className="bg-slate-900/50 backdrop-blur-sm border-slate-800">
                <CardContent className="p-12 text-center">
                  <FileText className="w-12 h-12 text-slate-600 mx-auto mb-4" />
                  <p className="text-slate-400">Select a finding to view details</p>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
    </Layout>
  );
};

export default ReportViewer;
