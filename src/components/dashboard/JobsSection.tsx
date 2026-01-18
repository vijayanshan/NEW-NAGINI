import { useState, useEffect } from 'react'
import { jobsApi, Job } from '@/services/api'
import { toast } from 'sonner'
import { 
  Loader2, Plus, Briefcase, MapPin, Clock, DollarSign, Trash2 
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Card } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

type JobType = 'full-time' | 'part-time' | 'contract' | 'remote'

export default function JobsSection({ userId }: { userId: string }) {
  const [jobs, setJobs] = useState<Job[]>([])
  const [loading, setLoading] = useState(true)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  
  const [title, setTitle] = useState('')
  const [company, setCompany] = useState('')
  const [location, setLocation] = useState('')
  const [jobType, setJobType] = useState<JobType>('full-time')
  const [description, setDescription] = useState('')
  const [salaryRange, setSalaryRange] = useState('')

  useEffect(() => {
    fetchJobs()
  }, [])

  const fetchJobs = async () => {
    try {
      const data = await jobsApi.getJobs()
      setJobs(data)
    } catch (error) {
      console.error('Error fetching jobs:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async () => {
    if (!title.trim() || !company.trim() || !description.trim()) {
      toast.error('Please fill in all required fields')
      return
    }
    
    setSubmitting(true)
    try {
      await jobsApi.createJob({
        userId,
        title: title.trim(),
        company: company.trim(),
        location: location.trim() || null,
        jobType,
        description: description.trim(),
        salaryRange: salaryRange.trim() || null
      })
      
      toast.success('Job posted successfully!')
      setTitle('')
      setCompany('')
      setLocation('')
      setJobType('full-time')
      setDescription('')
      setSalaryRange('')
      setDialogOpen(false)
      fetchJobs()
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to post job'
      toast.error(message)
    } finally {
      setSubmitting(false)
    }
  }

  const handleDelete = async (jobId: string) => {
    try {
      await jobsApi.deleteJob(jobId)
      toast.success('Job deleted')
      fetchJobs()
    } catch (error) {
      console.error('Error deleting job:', error)
    }
  }

  const getJobTypeBadge = (type: JobType) => {
    const colors = {
      'full-time': 'bg-green-500/10 text-green-500',
      'part-time': 'bg-blue-500/10 text-blue-500',
      'contract': 'bg-yellow-500/10 text-yellow-500',
      'remote': 'bg-purple-500/10 text-purple-500'
    }
    return colors[type]
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-foreground">Jobs</h2>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="w-4 h-4 mr-2" />
              Post Job
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>Post a New Job</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="title">Job Title *</Label>
                <Input
                  id="title"
                  placeholder="e.g. Senior Developer"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="company">Company *</Label>
                <Input
                  id="company"
                  placeholder="e.g. Acme Inc"
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                />
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="location">Location</Label>
                  <Input
                    id="location"
                    placeholder="e.g. New York, NY"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="jobType">Job Type</Label>
                  <Select value={jobType} onValueChange={(v) => setJobType(v as JobType)}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="full-time">Full-time</SelectItem>
                      <SelectItem value="part-time">Part-time</SelectItem>
                      <SelectItem value="contract">Contract</SelectItem>
                      <SelectItem value="remote">Remote</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="salary">Salary Range</Label>
                <Input
                  id="salary"
                  placeholder="e.g. $80,000 - $120,000"
                  value={salaryRange}
                  onChange={(e) => setSalaryRange(e.target.value)}
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="description">Description *</Label>
                <Textarea
                  id="description"
                  placeholder="Describe the role, requirements, and responsibilities..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={5}
                />
              </div>
              
              <Button onClick={handleSubmit} disabled={submitting} className="w-full">
                {submitting ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Plus className="w-4 h-4 mr-2" />}
                {submitting ? 'Posting...' : 'Post Job'}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {jobs.length === 0 ? (
        <div className="text-center py-20">
          <Briefcase className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
          <p className="text-muted-foreground">No jobs posted yet. Be the first!</p>
        </div>
      ) : (
        <div className="space-y-4">
          {jobs.map((job) => (
            <Card key={job.id} className="p-6">
              <div className="flex justify-between items-start">
                <div className="space-y-2">
                  <div className="flex items-center gap-3">
                    <h3 className="text-xl font-semibold text-foreground">{job.title}</h3>
                    <Badge className={getJobTypeBadge(job.jobType)}>
                      {job.jobType}
                    </Badge>
                  </div>
                  
                  <div className="flex items-center gap-4 text-sm text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <Briefcase className="w-4 h-4" />
                      {job.company}
                    </span>
                    {job.location && (
                      <span className="flex items-center gap-1">
                        <MapPin className="w-4 h-4" />
                        {job.location}
                      </span>
                    )}
                    {job.salaryRange && (
                      <span className="flex items-center gap-1">
                        <DollarSign className="w-4 h-4" />
                        {job.salaryRange}
                      </span>
                    )}
                  </div>
                </div>
                
                {job.userId === userId && (
                  <Button variant="ghost" size="icon" onClick={() => handleDelete(job.id)}>
                    <Trash2 className="w-4 h-4 text-destructive" />
                  </Button>
                )}
              </div>
              
              <p className="mt-4 text-foreground whitespace-pre-wrap">{job.description}</p>
              
              <div className="mt-4 flex items-center justify-between text-sm text-muted-foreground">
                <span className="flex items-center gap-1">
                  <Clock className="w-4 h-4" />
                  {new Date(job.createdAt).toLocaleDateString()}
                </span>
                <span>Posted by {job.profile?.displayName || 'Anonymous'}</span>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
