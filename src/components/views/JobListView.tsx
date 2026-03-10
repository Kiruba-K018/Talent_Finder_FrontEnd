import React, { useState, useEffect, useMemo } from 'react';
import { useAppDispatch, useAppSelector } from '@hooks';
import { fetchAllJobs, setSelectedJob } from '@redux/slices/jobsSlice';
import { setActiveView } from '@redux/slices/uiSlice';
import { Button } from '../Button';
import { Card } from '../Card';
import { Badge } from '../Badge';
import type { Job } from '@types';

export const JobListView: React.FC = () => {
  const dispatch = useAppDispatch();
  const { list: jobs, loading } = useAppSelector((state) => state.jobs);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'closed'>('all');

  useEffect(() => {
    dispatch(fetchAllJobs());
  }, [dispatch]);

  const filteredJobs = useMemo(() => {
    return jobs.filter((job: Job) => {
      const matchesSearch = job.job_title.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesStatus =
        statusFilter === 'all' ||
        (statusFilter === 'active' && job.status === 'Open') ||
        (statusFilter === 'closed' && job.status === 'Closed');
      return matchesSearch && matchesStatus;
    });
  }, [jobs, searchQuery, statusFilter]);

  const handleJobClick = (job: Job) => {
    dispatch(setSelectedJob(job));
    dispatch(setActiveView('job_detail'));
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold text-gray-900">Job Posts</h1>
        <Button
          size="lg"
          onClick={() => dispatch(setActiveView('create_job'))}
        >
          + Create New Job
        </Button>
      </div>

      {/* Search and Filter */}
      <div className="flex gap-4">
        <input
          type="text"
          placeholder="Search jobs..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>

      {/* Status Filter Tabs */}
      <div className="flex gap-2">
        {(['all', 'active', 'closed'] as const).map((status) => (
          <button
            key={status}
            onClick={() => setStatusFilter(status)}
            className={`px-4 py-2 rounded-lg font-medium transition-colors ${
              statusFilter === status
                ? 'bg-blue-600 text-white'
                : 'bg-gray-200 text-gray-800 hover:bg-gray-300'
            }`}
          >
            {status.charAt(0).toUpperCase() + status.slice(1)}
          </button>
        ))}
      </div>

      {/* Job Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[...Array(6)].map((_, i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
      ) : filteredJobs.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredJobs.map((job: Job) => (
            <JobCard key={job.job_id} job={job} onClick={() => handleJobClick(job)} />
          ))}
        </div>
      ) : (
        <EmptyState />
      )}
    </div>
  );
};

interface JobCardProps {
  job: Job;
  onClick: () => void;
}

const JobCard: React.FC<JobCardProps> = ({ job, onClick }) => {
  return (
    <Card clickable onClick={onClick}>
      <div className="space-y-4">
        {/* Header with Status */}
        <div className="flex justify-between items-start gap-2">
          <div className="flex-1">
            <h3 className="text-lg font-semibold text-gray-900 truncate">{job.job_title}</h3>
            <p className="text-sm text-gray-600">{job.job_type}</p>
          </div>
          <div className={`px-3 py-1 rounded-full text-xs font-medium whitespace-nowrap ${job.status === 'Open' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'}`}>
            {job.status}
          </div>
        </div>

        {/* Details */}
        <div className="space-y-2 text-sm text-gray-600">
          <div className="flex items-center gap-2">
            📍 {job.location_preference}
          </div>
          <div>⏱️ Experience: {job.min_experience} - {job.max_experience} years</div>
          <div>👥 Candidates needed: {job.no_of_candidates_required}</div>
        </div>

        {/* Skills */}
        <div className="space-y-2">
          <p className="text-xs font-semibold text-gray-700">Required Skills</p>
          <div className="flex flex-wrap gap-1">
            {job.required_skills.slice(0, 3).map((skill: string) => (
              <Badge key={skill} variant="primary" size="sm">
                {skill}
              </Badge>
            ))}
            {job.required_skills.length > 3 && (
              <Badge variant="secondary" size="sm">
                +{job.required_skills.length - 3} more
              </Badge>
            )}
          </div>
        </div>

        {/* Description snippet */}
        <p className="text-xs text-gray-600 line-clamp-2">{job.description}</p>

        {/* Footer */}
        <div className="pt-4 border-t border-gray-200 text-xs text-gray-600">
          <span>📚 {job.min_educational_qualifications}</span>
        </div>
      </div>
    </Card>
  );
};

const SkeletonCard: React.FC = () => {
  return (
    <Card>
      <div className="space-y-4 animate-pulse">
        <div className="h-6 bg-gray-300 rounded w-3/4"></div>
        <div className="h-4 bg-gray-300 rounded w-1/2"></div>
        <div className="space-y-2">
          <div className="h-4 bg-gray-300 rounded w-full"></div>
          <div className="h-4 bg-gray-300 rounded w-4/5"></div>
        </div>
        <div className="pt-4 border-t border-gray-200">
          <div className="h-4 bg-gray-300 rounded w-1/3"></div>
        </div>
      </div>
    </Card>
  );
};

const EmptyState: React.FC = () => {
  const dispatch = useAppDispatch();

  return (
    <div className="text-center py-12">
      <p className="text-5xl mb-4">📋</p>
      <h2 className="text-2xl font-semibold text-gray-900 mb-2">No job posts yet</h2>
      <p className="text-gray-600 mb-6">Start recruiting by creating your first job post</p>
      <Button onClick={() => dispatch(setActiveView('create_job'))}>
        Create Job Post
      </Button>
    </div>
  );
};
