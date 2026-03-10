import React, { useEffect, useState } from 'react';
import { useAppDispatch, useAppSelector } from '@hooks';
import { closeJob, setSelectedJob } from '@redux/slices/jobsSlice';
import { setActiveView } from '@redux/slices/uiSlice';
import { usePolling, useToast } from '@hooks';
import { Button } from '../Button';
import { Badge } from '../Badge';
import { Modal } from '../Modal';
import { Card } from '../Card';
import { ScoringProgressAnimation } from '../ScoringProgressAnimation';
import { ScoringProgressModal } from '../ScoringProgressModal';
import { Icon } from '../Icon';

export const JobDetailView: React.FC = () => {
  const dispatch = useAppDispatch();
  const { selectedJob } = useAppSelector((state) => state.jobs);
  const sourceRun = useAppSelector(
    (state) => selectedJob && state.sourceRun.runsByJobId[selectedJob.job_id]
  );
  const [showCloseConfirm, setShowCloseConfirm] = useState(false);
  const [showProgressModal, setShowProgressModal] = useState(false);
  const { showToast } = useToast();

  if (!selectedJob) {
    return <div className="text-center py-12">No job selected</div>;
  }


  const handleCloseJob = async () => {
    dispatch(closeJob(selectedJob.job_id));
    setShowCloseConfirm(false);
    showToast('Job closed successfully', 'success');
  };

  return (
    <div className="space-y-6 px-4 py-6">
      <BackButton />

      <div className="grid grid-cols-3 gap-6">
        {/* Left Column - Job Details */}
        <div className="col-span-2 space-y-6">
          <Card>
            <div className="space-y-4">
              {/* Title and Status */}
              <div className="flex justify-between items-start">
                <div>
                  <h1 className="text-3xl font-bold text-gray-900">{selectedJob.job_title}</h1>
                  <p className="text-gray-600 mt-1">{selectedJob.job_type}</p>
                </div>
                <div className={`px-4 py-2 rounded-lg text-sm font-medium ${selectedJob.status === 'Open' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'}`}>
                  {selectedJob.status}
                </div>
              </div>

              {/* Job Details Grid */}
              <div className="grid grid-cols-2 gap-4 py-4 border-y border-gray-200">
                <div>
                  <p className="text-sm text-gray-600">Location</p>
                  <p className="text-lg font-semibold">{selectedJob.location_preference}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Job Type</p>
                  <p className="text-lg font-semibold">{selectedJob.job_type}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Candidates Needed</p>
                  <p className="text-lg font-semibold">{selectedJob.no_of_candidates_required}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Experience</p>
                  <p className="text-lg font-semibold">{selectedJob.min_experience} - {selectedJob.max_experience} years</p>
                </div>
              </div>

              {/* Skills Section */}
              <div className="space-y-3">
                <div>
                  <h3 className="font-semibold text-gray-900 mb-2">Required Skills</h3>
                  <div className="flex flex-wrap gap-2">
                    {selectedJob.required_skills.map((skill: string) => (
                      <Badge key={skill} variant="primary">
                        {skill}
                      </Badge>
                    ))}
                  </div>
                </div>

                {selectedJob.preferred_skills && selectedJob.preferred_skills.length > 0 && (
                  <div>
                    <h3 className="font-semibold text-gray-900 mb-2">Preferred Skills</h3>
                    <div className="flex flex-wrap gap-2">
                      {selectedJob.preferred_skills.map((skill: string) => (
                        <Badge key={skill} variant="secondary">
                          {skill}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Education and Description */}
              <div className="pt-4 border-t border-gray-200 space-y-4">
                <div>
                  <p className="text-sm text-gray-600 mb-2">Education Qualifications</p>
                  <p className="text-gray-900">{selectedJob.min_educational_qualifications}</p>
                </div>

                <div>
                  <h3 className="font-semibold text-gray-900 mb-2">Job Description</h3>
                  <p className="text-gray-700 whitespace-pre-wrap">{selectedJob.description}</p>
                </div>
              </div>

              {/* Job Version Info */}
              <div className="pt-4 border-t border-gray-200 text-sm text-gray-600">
                <p>Version: {selectedJob.version}</p>
              </div>
            </div>
          </Card>

          {/* Source Run Status */}
          {sourceRun && (
            <Card>
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Sourcing Status</h3>
              {sourceRun.status === 'running' ? (
                <ScoringProgressAnimation sourceRun={sourceRun} />
              ) : (
                <SourceRunStatusSummary sourceRun={sourceRun} />
              )}
            </Card>
          )}
        </div>

        {/* Right Column - Actions */}
        <div className="col-span-1">
          <Card>
            <div className="space-y-4">
              {selectedJob.status === 'Open' && (
                <>
                    <Button
                      variant="primary"
                      size="lg"
                      className="w-full"
                      onClick={() => {
                      dispatch(setSelectedJob(selectedJob));
                      dispatch(setActiveView('shortlist'));
                      }}
                    >
                      View Candidates
                    </Button>

                  {sourceRun?.status === 'running' && (
                    <Button
                      variant="secondary"
                      size="lg"
                      className="w-full"
                      onClick={() => setShowProgressModal(true)}
                    >
                      Show Progress
                    </Button>
                  )}
                </>
              )}

              {selectedJob.status === 'Open' && (
                <Button
                  variant="danger"
                  size="lg"
                  className="w-full"
                  onClick={() => setShowCloseConfirm(true)}
                >
                  Close Job
                </Button>
              )}

              
            </div>
          </Card>
        </div>
      </div>

      {/* Close Job Confirmation Modal */}
      <Modal
        isOpen={showCloseConfirm}
        title="Close Job"
        onClose={() => setShowCloseConfirm(false)}
        actions={
          <>
            <Button variant="secondary" onClick={() => setShowCloseConfirm(false)}>
              Cancel
            </Button>
            <Button variant="danger" onClick={handleCloseJob}>
              Close Job
            </Button>
          </>
        }
      >
        <p className="text-gray-700">Are you sure you want to close this job post? This action cannot be undone.</p>
      </Modal>

      {/* Scoring Progress Modal */}
      {selectedJob && (
        <ScoringProgressModal
          jobId={selectedJob.job_id}
          isOpen={showProgressModal}
          onClose={() => setShowProgressModal(false)}
        />
      )}
    </div>
  );
};

const BackButton: React.FC = () => {
  const dispatch = useAppDispatch();

  return (
    <button
      onClick={() => {
        dispatch(setSelectedJob(null));
        dispatch(setActiveView('job_list'));
      }}
      className="flex items-center gap-2 text-blue-600 hover:text-blue-700 font-medium transition-colors"
    >
      ← Back to Jobs
    </button>
  );
};

interface StatItemProps {
  label: string;
  value: number;
  icon: 'chart' | 'star' | 'check';
}

const StatItem: React.FC<StatItemProps> = ({ label, value, icon }) => {
  return (
    <div className="flex justify-between items-center">
      <span className="text-gray-600">{label}</span>
      <span className="flex items-center gap-2">
        <Icon name={icon} size="lg" className="text-blue-600" />
        <span className="text-xl font-bold text-blue-600">{value}</span>
      </span>
    </div>
  );
};

interface SourceRunStatusSummaryProps {
  sourceRun: any;
}

const SourceRunStatusSummary: React.FC<SourceRunStatusSummaryProps> = ({ sourceRun }) => {
  const statusColorMap = {
    completed: 'text-green-600',
    failed: 'text-red-600',
    pending: 'text-gray-600',
  };
  const statusColor = statusColorMap[sourceRun.status as keyof typeof statusColorMap] || 'text-gray-600';

  return (
    <div className="space-y-3">
      <div className={`text-center py-4 text-lg font-semibold ${statusColor}`}>
        {sourceRun.status === 'completed' && '✓ Completed'}
        {sourceRun.status === 'failed' && '✕ Failed'}
        {sourceRun.status === 'pending' && '⏳ Pending'}
      </div>
    </div>
  );
};
