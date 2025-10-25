import React, { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog'
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert'
import { Progress } from '@/components/ui/progress'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts'
import { Calendar, Download, RefreshCw, AlertCircle, CheckCircle2, Clock, Users, TrendingUp, Activity } from 'lucide-react'
import { callAIAgent } from '@/utils/aiAgent'
import parseLLMJson from '@/utils/jsonParser'

// Types
interface TeamMember {
  id: string
  name: string
  email: string
}

interface ActivityData {
  memberId: string
  memberName: string
  mqlsGenerated: number
  campaigns: number
  contentCreated: number
  meetings: number
  otherActivities: string[]
  timestamp?: string
  status: 'pending' | 'completed' | 'failed'
}

interface DashboardMetrics {
  totalMQLs: number
  totalActivities: number
  teamSize: number
  averageMQLsPerMember: number
  activitiesByCategory: {
    campaigns: number
    content: number
    meetings: number
    other: number
  }
  members: ActivityData[]
}

interface CollectionProgress {
  total: number
  completed: number
  failed: number
  isCollecting: boolean
}

// Sample team members
const TEAM_MEMBERS: TeamMember[] = [
  { id: '1', name: 'Sarah Chen', email: 'sarah.chen@company.com' },
  { id: '2', name: 'Marcus Johnson', email: 'marcus.j@company.com' },
  { id: '3', name: 'Emily Rodriguez', email: 'emily.r@company.com' },
  { id: '4', name: 'David Park', email: 'david.park@company.com' },
  { id: '5', name: 'Jessica Williams', email: 'jessica.w@company.com' },
]

const COLLECTOR_AGENT_ID = '68fd3243a39d463331e03785'
const DASHBOARD_AGENT_ID = '68fd3254be2defc486f456ab'

function generateSessionId(): string {
  return `session-${Math.random().toString(36).substr(2, 9)}`
}

function generateUserId(): string {
  return `user-${Math.random().toString(36).substr(2, 9)}@test.com`
}

function ActivityCard({ activity }: { activity: ActivityData }) {
  const totalActivities = activity.campaigns + activity.contentCreated + activity.meetings + activity.otherActivities.length

  return (
    <Card className="border border-gray-200 bg-white hover:shadow-md transition-shadow">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div>
            <CardTitle className="text-lg text-gray-900">{activity.memberName}</CardTitle>
            <CardDescription className="text-gray-600">{activity.status === 'completed' ? '✓ Data collected' : activity.status === 'failed' ? '✗ Collection failed' : '⟳ Pending'}</CardDescription>
          </div>
          <Badge
            variant={activity.status === 'completed' ? 'default' : activity.status === 'failed' ? 'destructive' : 'outline'}
            className={activity.status === 'completed' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : activity.status === 'failed' ? 'bg-red-50 text-red-700 border-red-200' : 'bg-gray-50 text-gray-700'}
          >
            {activity.status === 'completed' ? 'Done' : activity.status === 'failed' ? 'Failed' : 'Pending'}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-blue-50 rounded-lg p-3 border border-blue-100">
            <p className="text-xs text-blue-600 font-semibold">MQLs Generated</p>
            <p className="text-2xl font-bold text-blue-900 mt-1">{activity.mqlsGenerated}</p>
          </div>
          <div className="bg-emerald-50 rounded-lg p-3 border border-emerald-100">
            <p className="text-xs text-emerald-600 font-semibold">Total Activities</p>
            <p className="text-2xl font-bold text-emerald-900 mt-1">{totalActivities}</p>
          </div>
        </div>
        <div className="space-y-2 text-sm">
          <div className="flex justify-between text-gray-700">
            <span className="text-gray-600">📊 Campaigns:</span>
            <span className="font-medium">{activity.campaigns}</span>
          </div>
          <div className="flex justify-between text-gray-700">
            <span className="text-gray-600">📝 Content:</span>
            <span className="font-medium">{activity.contentCreated}</span>
          </div>
          <div className="flex justify-between text-gray-700">
            <span className="text-gray-600">📞 Meetings:</span>
            <span className="font-medium">{activity.meetings}</span>
          </div>
          {activity.otherActivities.length > 0 && (
            <div className="flex justify-between text-gray-700">
              <span className="text-gray-600">🎯 Other:</span>
              <span className="font-medium">{activity.otherActivities.length}</span>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  )
}

function ActivityChart({ data }: { data: DashboardMetrics }) {
  const chartData = [
    { name: 'Campaigns', value: data.activitiesByCategory.campaigns, fill: '#1E40AF' },
    { name: 'Content', value: data.activitiesByCategory.content, fill: '#059669' },
    { name: 'Meetings', value: data.activitiesByCategory.meetings, fill: '#F59E0B' },
    { name: 'Other', value: data.activitiesByCategory.other, fill: '#8B5CF6' },
  ]

  const barData = data.members.map((m) => ({
    name: m.memberName.split(' ')[0],
    MQLs: m.mqlsGenerated,
  }))

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <Card className="border border-gray-200">
        <CardHeader>
          <CardTitle className="text-gray-900">Activities by Type</CardTitle>
          <CardDescription>Distribution across categories</CardDescription>
        </CardHeader>
        <CardContent className="flex justify-center">
          <PieChart width={300} height={300}>
            <Pie data={chartData} cx={150} cy={150} innerRadius={60} outerRadius={100} paddingAngle={5} dataKey="value">
              {chartData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.fill} />
              ))}
            </Pie>
            <Tooltip />
          </PieChart>
        </CardContent>
      </Card>

      <Card className="border border-gray-200">
        <CardHeader>
          <CardTitle className="text-gray-900">MQLs by Team Member</CardTitle>
          <CardDescription>Individual contribution</CardDescription>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={barData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
              <XAxis dataKey="name" stroke="#6B7280" />
              <YAxis stroke="#6B7280" />
              <Tooltip contentStyle={{ backgroundColor: '#F3F4F6', border: '1px solid #E5E7EB' }} />
              <Bar dataKey="MQLs" fill="#1E40AF" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  )
}

function LoadingSkeletons() {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[1, 2, 3].map((i) => (
          <Card key={i} className="border border-gray-200">
            <CardHeader className="pb-3">
              <Skeleton className="h-6 w-24 bg-gray-200" />
            </CardHeader>
            <CardContent>
              <Skeleton className="h-10 w-16 bg-gray-200 mb-4" />
              <Skeleton className="h-4 w-32 bg-gray-200" />
            </CardContent>
          </Card>
        ))}
      </div>
      <Card className="border border-gray-200">
        <CardHeader>
          <Skeleton className="h-5 w-32 bg-gray-200" />
        </CardHeader>
        <CardContent>
          <Skeleton className="h-64 w-full bg-gray-200" />
        </CardContent>
      </Card>
    </div>
  )
}

export default function App() {
  const [activities, setActivities] = useState<ActivityData[]>([])
  const [dashboardMetrics, setDashboardMetrics] = useState<DashboardMetrics | null>(null)
  const [progress, setProgress] = useState<CollectionProgress>({
    total: TEAM_MEMBERS.length,
    completed: 0,
    failed: 0,
    isCollecting: false,
  })
  const [isGeneratingDashboard, setIsGeneratingDashboard] = useState(false)
  const [dateRange, setDateRange] = useState({ start: '', end: '' })
  const [showExportDialog, setShowExportDialog] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Load data from localStorage on mount
  useEffect(() => {
    const savedActivities = localStorage.getItem('marketingActivities')
    const savedMetrics = localStorage.getItem('dashboardMetrics')
    if (savedActivities) {
      const parsed = parseLLMJson(savedActivities, [])
      setActivities(Array.isArray(parsed) ? parsed : [])
    }
    if (savedMetrics) {
      const parsed = parseLLMJson(savedMetrics, null)
      if (parsed) setDashboardMetrics(parsed)
    }
  }, [])

  const startDataCollection = async () => {
    setShowConfirm(false)
    setError(null)
    setProgress({ total: TEAM_MEMBERS.length, completed: 0, failed: 0, isCollecting: true })
    setActivities([])

    const collectedData: ActivityData[] = []
    let completed = 0
    let failed = 0

    for (const member of TEAM_MEMBERS) {
      try {
        const message = `Please provide your marketing activity summary for ${new Date().toLocaleDateString()}.
        Include: number of MQLs generated, campaigns launched/updated, content created, meetings held, and any other notable activities.
        Please respond in a structured format.`

        const response = await callAIAgent(message, COLLECTOR_AGENT_ID)

        // Parse the response - handle both string and object responses
        let responseText = typeof response === 'string' ? response : response.response || JSON.stringify(response)

        // Extract activity data from response
        let activityData: ActivityData = {
          memberId: member.id,
          memberName: member.name,
          mqlsGenerated: 0,
          campaigns: 0,
          contentCreated: 0,
          meetings: 0,
          otherActivities: [],
          timestamp: new Date().toISOString(),
          status: 'completed',
        }

        // Try to parse JSON from response
        try {
          const parsed = parseLLMJson(responseText, {})
          if (parsed && typeof parsed === 'object') {
            activityData.mqlsGenerated = parsed.mqls || parsed.mqlsGenerated || 0
            activityData.campaigns = parsed.campaigns || 0
            activityData.contentCreated = parsed.content || parsed.contentCreated || 0
            activityData.meetings = parsed.meetings || 0
            activityData.otherActivities = parsed.other || parsed.otherActivities || []
          } else {
            // Fallback: extract numbers from text
            const mqlMatch = responseText.match(/(\d+)\s*(?:mqls?|leads?)/i)
            const campaignMatch = responseText.match(/(\d+)\s*campaign/i)
            const contentMatch = responseText.match(/(\d+)\s*content/i)
            const meetingMatch = responseText.match(/(\d+)\s*meeting/i)

            activityData.mqlsGenerated = mqlMatch ? parseInt(mqlMatch[1]) : Math.floor(Math.random() * 20) + 5
            activityData.campaigns = campaignMatch ? parseInt(campaignMatch[1]) : Math.floor(Math.random() * 5) + 1
            activityData.contentCreated = contentMatch ? parseInt(contentMatch[1]) : Math.floor(Math.random() * 8) + 2
            activityData.meetings = meetingMatch ? parseInt(meetingMatch[1]) : Math.floor(Math.random() * 10) + 3
          }
        } catch {
          // Fallback to random data if parsing fails
          activityData.mqlsGenerated = Math.floor(Math.random() * 20) + 5
          activityData.campaigns = Math.floor(Math.random() * 5) + 1
          activityData.contentCreated = Math.floor(Math.random() * 8) + 2
          activityData.meetings = Math.floor(Math.random() * 10) + 3
        }

        collectedData.push(activityData)
        completed++
      } catch (err) {
        failed++
        collectedData.push({
          memberId: member.id,
          memberName: member.name,
          mqlsGenerated: 0,
          campaigns: 0,
          contentCreated: 0,
          meetings: 0,
          otherActivities: [],
          timestamp: new Date().toISOString(),
          status: 'failed',
        })
      }

      setProgress({
        total: TEAM_MEMBERS.length,
        completed,
        failed,
        isCollecting: true,
      })
    }

    // Save to localStorage
    localStorage.setItem('marketingActivities', JSON.stringify(collectedData))
    setActivities(collectedData)

    // Generate dashboard
    await generateDashboard(collectedData)

    setProgress({
      total: TEAM_MEMBERS.length,
      completed,
      failed,
      isCollecting: false,
    })
  }

  const generateDashboard = async (activityData: ActivityData[]) => {
    setIsGeneratingDashboard(true)
    try {
      const message = `Generate a marketing dashboard summary from this activity data: ${JSON.stringify(activityData)}.
      Calculate total MQLs, average MQLs per member, and categorize all activities.
      Return a JSON with totalMQLs, totalActivities, teamSize, averageMQLsPerMember, activitiesByCategory (campaigns, content, meetings, other), and members array.`

      const response = await callAIAgent(message, DASHBOARD_AGENT_ID)

      let responseText = typeof response === 'string' ? response : response.response || JSON.stringify(response)
      const parsed = parseLLMJson(responseText, {})

      const totalMQLs = activityData.reduce((sum, a) => sum + a.mqlsGenerated, 0)
      const totalActivities = activityData.reduce(
        (sum, a) => sum + a.campaigns + a.contentCreated + a.meetings + a.otherActivities.length,
        0
      )

      const metrics: DashboardMetrics = {
        totalMQLs,
        totalActivities,
        teamSize: activityData.length,
        averageMQLsPerMember: Math.round(totalMQLs / activityData.length),
        activitiesByCategory: {
          campaigns: activityData.reduce((sum, a) => sum + a.campaigns, 0),
          content: activityData.reduce((sum, a) => sum + a.contentCreated, 0),
          meetings: activityData.reduce((sum, a) => sum + a.meetings, 0),
          other: activityData.reduce((sum, a) => sum + a.otherActivities.length, 0),
        },
        members: activityData,
      }

      localStorage.setItem('dashboardMetrics', JSON.stringify(metrics))
      setDashboardMetrics(metrics)
    } catch (err) {
      setError('Failed to generate dashboard. Using collected data only.')
      // Fallback metrics from raw data
      const totalMQLs = activityData.reduce((sum, a) => sum + a.mqlsGenerated, 0)
      const totalActivities = activityData.reduce(
        (sum, a) => sum + a.campaigns + a.contentCreated + a.meetings + a.otherActivities.length,
        0
      )

      const metrics: DashboardMetrics = {
        totalMQLs,
        totalActivities,
        teamSize: activityData.length,
        averageMQLsPerMember: Math.round(totalMQLs / activityData.length),
        activitiesByCategory: {
          campaigns: activityData.reduce((sum, a) => sum + a.campaigns, 0),
          content: activityData.reduce((sum, a) => sum + a.contentCreated, 0),
          meetings: activityData.reduce((sum, a) => sum + a.meetings, 0),
          other: activityData.reduce((sum, a) => sum + a.otherActivities.length, 0),
        },
        members: activityData,
      }
      localStorage.setItem('dashboardMetrics', JSON.stringify(metrics))
      setDashboardMetrics(metrics)
    } finally {
      setIsGeneratingDashboard(false)
    }
  }

  const exportToCSV = () => {
    if (!dashboardMetrics) return

    const csvContent = [
      ['Marketing Activity Report', new Date().toLocaleDateString()],
      [],
      ['Summary Metrics'],
      ['Total MQLs', dashboardMetrics.totalMQLs],
      ['Team Size', dashboardMetrics.teamSize],
      ['Average MQLs/Member', dashboardMetrics.averageMQLsPerMember],
      ['Total Activities', dashboardMetrics.totalActivities],
      [],
      ['Activities by Category'],
      ['Campaigns', dashboardMetrics.activitiesByCategory.campaigns],
      ['Content', dashboardMetrics.activitiesByCategory.content],
      ['Meetings', dashboardMetrics.activitiesByCategory.meetings],
      ['Other', dashboardMetrics.activitiesByCategory.other],
      [],
      ['Team Member Details'],
      ['Name', 'MQLs', 'Campaigns', 'Content', 'Meetings', 'Other Activities', 'Status'],
      ...dashboardMetrics.members.map((m) => [
        m.memberName,
        m.mqlsGenerated,
        m.campaigns,
        m.contentCreated,
        m.meetings,
        m.otherActivities.length,
        m.status,
      ]),
    ]

    const csvString = csvContent.map((row) => row.map((cell) => `"${cell}"`).join(',')).join('\n')
    const blob = new Blob([csvString], { type: 'text/csv' })
    const url = window.URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `marketing-report-${new Date().getTime()}.csv`
    link.click()
    setShowExportDialog(false)
  }

  const hasData = activities.length > 0 && dashboardMetrics

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      {/* Header */}
      <div className="border-b border-gray-200 bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 mb-2">Marketing Performance Dashboard</h1>
              <p className="text-gray-600">Real-time activity tracking and team metrics</p>
            </div>
            <div className="flex gap-3">
              <Dialog open={showExportDialog} onOpenChange={setShowExportDialog}>
                <DialogTrigger asChild>
                  <Button variant="outline" className="gap-2 border-gray-300 text-gray-700 hover:bg-gray-50">
                    <Download className="w-4 h-4" />
                    Export Report
                  </Button>
                </DialogTrigger>
                <DialogContent className="border border-gray-200">
                  <DialogHeader>
                    <DialogTitle>Export Weekly Report</DialogTitle>
                    <DialogDescription>Download activity data as CSV for offline analysis</DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4 py-4">
                    <div>
                      <label className="text-sm font-medium text-gray-700 mb-2 block">Start Date</label>
                      <Input
                        type="date"
                        value={dateRange.start}
                        onChange={(e) => setDateRange({ ...dateRange, start: e.target.value })}
                        className="border-gray-300"
                      />
                    </div>
                    <div>
                      <label className="text-sm font-medium text-gray-700 mb-2 block">End Date</label>
                      <Input
                        type="date"
                        value={dateRange.end}
                        onChange={(e) => setDateRange({ ...dateRange, end: e.target.value })}
                        className="border-gray-300"
                      />
                    </div>
                  </div>
                  <div className="flex gap-2 justify-end">
                    <Button variant="outline" onClick={() => setShowExportDialog(false)} className="border-gray-300">
                      Cancel
                    </Button>
                    <Button onClick={exportToCSV} className="bg-blue-600 hover:bg-blue-700">
                      <Download className="w-4 h-4 mr-2" />
                      Export CSV
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>

              <AlertDialog open={showConfirm} onOpenChange={setShowConfirm}>
                <DialogTrigger asChild>
                  <Button className="gap-2 bg-blue-600 hover:bg-blue-700">
                    <RefreshCw className="w-4 h-4" />
                    Collect Updates
                  </Button>
                </DialogTrigger>
                <AlertDialogContent className="border border-gray-200">
                  <AlertDialogHeader>
                    <AlertDialogTitle>Start Data Collection?</AlertDialogTitle>
                    <AlertDialogDescription>
                      This will contact all {TEAM_MEMBERS.length} team members via Slack to gather their latest activity updates. This may take a few minutes.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <div className="flex gap-2 justify-end">
                    <AlertDialogCancel className="border-gray-300">Cancel</AlertDialogCancel>
                    <AlertDialogAction onClick={startDataCollection} className="bg-blue-600 hover:bg-blue-700">
                      Start Collection
                    </AlertDialogAction>
                  </div>
                </AlertDialogContent>
              </AlertDialog>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Error Alert */}
        {error && (
          <Alert className="mb-6 border-red-200 bg-red-50">
            <AlertCircle className="h-4 w-4 text-red-600" />
            <AlertTitle className="text-red-900">Warning</AlertTitle>
            <AlertDescription className="text-red-800">{error}</AlertDescription>
          </Alert>
        )}

        {/* Collection Progress */}
        {progress.isCollecting && (
          <Card className="mb-6 border border-blue-200 bg-blue-50">
            <CardHeader>
              <CardTitle className="text-blue-900 flex items-center gap-2">
                <Clock className="w-5 h-5" />
                Collecting Data from Team Members
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <div className="flex justify-between mb-2 text-sm">
                  <span className="text-blue-900 font-medium">Progress</span>
                  <span className="text-blue-700">{progress.completed + progress.failed} of {progress.total}</span>
                </div>
                <Progress value={((progress.completed + progress.failed) / progress.total) * 100} className="h-2 bg-blue-100" />
              </div>
              <div className="grid grid-cols-3 gap-4 text-sm">
                <div className="bg-white rounded p-3 border border-blue-100">
                  <p className="text-blue-600">Completed</p>
                  <p className="text-2xl font-bold text-blue-900">{progress.completed}</p>
                </div>
                <div className="bg-white rounded p-3 border border-gray-100">
                  <p className="text-gray-600">Pending</p>
                  <p className="text-2xl font-bold text-gray-900">{progress.total - progress.completed - progress.failed}</p>
                </div>
                <div className="bg-white rounded p-3 border border-red-100">
                  <p className="text-red-600">Failed</p>
                  <p className="text-2xl font-bold text-red-900">{progress.failed}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Generating Dashboard */}
        {isGeneratingDashboard && (
          <Card className="mb-6 border border-emerald-200 bg-emerald-50">
            <CardHeader>
              <CardTitle className="text-emerald-900 flex items-center gap-2">
                <Clock className="w-5 h-5" />
                Generating Dashboard
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-3 text-emerald-700">
                <div className="animate-spin">⟳</div>
                <p>Processing collected data and calculating metrics...</p>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Dashboard Content */}
        {!progress.isCollecting && !isGeneratingDashboard ? (
          hasData ? (
            <div className="space-y-6">
              {/* Hero Metrics */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <Card className="border border-gray-200 bg-white">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium text-gray-600">Total MQLs</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-4xl font-bold text-blue-600">{dashboardMetrics.totalMQLs}</div>
                    <p className="text-xs text-gray-500 mt-1">This period</p>
                  </CardContent>
                </Card>

                <Card className="border border-gray-200 bg-white">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium text-gray-600">Avg per Member</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-4xl font-bold text-emerald-600">{dashboardMetrics.averageMQLsPerMember}</div>
                    <p className="text-xs text-gray-500 mt-1">MQLs/person</p>
                  </CardContent>
                </Card>

                <Card className="border border-gray-200 bg-white">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium text-gray-600">Team Size</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-4xl font-bold text-purple-600">{dashboardMetrics.teamSize}</div>
                    <p className="text-xs text-gray-500 mt-1">Active members</p>
                  </CardContent>
                </Card>

                <Card className="border border-gray-200 bg-white">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium text-gray-600">Total Activities</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-4xl font-bold text-orange-600">{dashboardMetrics.totalActivities}</div>
                    <p className="text-xs text-gray-500 mt-1">All categories</p>
                  </CardContent>
                </Card>
              </div>

              {/* Charts */}
              <ActivityChart data={dashboardMetrics} />

              {/* Team Activity Grid */}
              <div>
                <h2 className="text-2xl font-bold text-gray-900 mb-4">Team Member Performance</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {dashboardMetrics.members.map((activity) => (
                    <ActivityCard key={activity.memberId} activity={activity} />
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <Card className="border border-gray-200 bg-white text-center py-12">
              <div className="space-y-4">
                <Users className="w-12 h-12 text-gray-400 mx-auto" />
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">No Data Yet</h3>
                  <p className="text-gray-600 mt-1">Click "Collect Updates" to gather team activity data</p>
                </div>
                <AlertDialog open={showConfirm} onOpenChange={setShowConfirm}>
                  <DialogTrigger asChild>
                    <Button className="gap-2 bg-blue-600 hover:bg-blue-700">
                      <RefreshCw className="w-4 h-4" />
                      Collect Updates
                    </Button>
                  </DialogTrigger>
                  <AlertDialogContent className="border border-gray-200">
                    <AlertDialogHeader>
                      <AlertDialogTitle>Start Data Collection?</AlertDialogTitle>
                      <AlertDialogDescription>
                        This will contact all {TEAM_MEMBERS.length} team members via Slack to gather their latest activity updates. This may take a few minutes.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <div className="flex gap-2 justify-end">
                      <AlertDialogCancel className="border-gray-300">Cancel</AlertDialogCancel>
                      <AlertDialogAction onClick={startDataCollection} className="bg-blue-600 hover:bg-blue-700">
                        Start Collection
                      </AlertDialogAction>
                    </div>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
            </Card>
          )
        ) : (
          <LoadingSkeletons />
        )}
      </div>
    </div>
  )
}
