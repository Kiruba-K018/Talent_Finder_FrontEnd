import React, { useEffect, useState } from 'react';
import { useAppDispatch, useAppSelector } from '@hooks';
import { fetchShortlist, fetchCandidateDetail, setSelectedCandidate, addNote } from '@redux/slices/shortlistSlice';
import { setActiveView } from '@redux/slices/uiSlice';
import { useToast } from '@hooks';
import { Button } from '../Button';
import { Badge } from '../Badge';
import { Card } from '../Card';
import { Icon } from '../Icon';
import { Tooltip } from '../Tooltip';
import { formatNumber } from '@utils';
import type { ShortlistListItem, CandidateDetail } from '@types';

export const ShortlistView: React.FC = () => {
  const dispatch = useAppDispatch();
  const { selectedJob } = useAppSelector((state) => state.jobs);
  const { candidates, selectedCandidate, loading } = useAppSelector((state) => state.shortlist);
  const { showToast } = useToast();
  const [searchQuery, setSearchQuery] = useState('');
  const [candidateNames, setCandidateNames] = useState<Record<string, string>>({});
  const [loadingNames, setLoadingNames] = useState(false);

  if (!selectedJob) {
    return <div className="text-center py-12">No job selected</div>;
  }

  useEffect(() => {
    dispatch(fetchShortlist(selectedJob.job_id));
  }, [dispatch, selectedJob.job_id]);

  // Preload all candidate names when shortlist loads
  useEffect(() => {
    if (candidates.length === 0 || loadingNames) return;
    
    const loadAllCandidateNames = async () => {
      setLoadingNames(true);
      const names: Record<string, string> = {};
      
      for (const candidate of candidates) {
        try {
          const result = await dispatch(
            fetchCandidateDetail({ jobId: selectedJob.job_id, candidateId: candidate.candidate_id })
          ).unwrap();
          names[candidate.candidate_id] = result.candidate_name || candidate.candidate_id;
        } catch {
          names[candidate.candidate_id] = candidate.candidate_id;
        }
      }
      
      setCandidateNames(names);
      setLoadingNames(false);
    };

    loadAllCandidateNames();
  }, [candidates, dispatch, selectedJob.job_id]);

  const handleCandidateClick = async (candidateId: string) => {
    try {
      await dispatch(
        fetchCandidateDetail({ jobId: selectedJob!.job_id, candidateId })
      ).unwrap();
    } catch (error: any) {
      showToast('Failed to load candidate details', 'error');
    }
  };

  const handleBack = () => {
    dispatch(setSelectedCandidate(null));
  };

  const filteredCandidates = candidates.filter((candidate) => {
    const name = candidateNames[candidate.candidate_id] || candidate.candidate_id;
    return (
      name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      candidate.candidate_id.toLowerCase().includes(searchQuery.toLowerCase())
    );
  });

  // Show candidate detail view
  if (selectedCandidate) {
    return (
      <CandidateDetailView candidate={selectedCandidate} onBack={handleBack} jobId={selectedJob.job_id} />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <button
          onClick={() => dispatch(setActiveView('job_detail'))}
          className="flex items-center gap-2 text-blue-600 hover:text-blue-700 font-medium"
        >
          <Icon name="back" size="md" />
          Back
        </button>
        <h1 className="text-3xl font-bold">{selectedJob.job_title} - Shortlist</h1>
      </div>

      {/* Summary */}
      <Card className="bg-gradient-to-r from-blue-50 to-indigo-50">
        <div className="grid grid-cols-3 gap-6">
          <div>
            <p className="text-sm text-gray-600">Total Candidates</p>
            <p className="text-3xl font-bold text-blue-600">{candidates.length}</p>
          </div>
          <div>
            <p className="text-sm text-gray-600">Reviewed</p>
            <p className="text-3xl font-bold text-green-600">
              {candidates.filter((c) => c.reviewed_by).length}
            </p>
          </div>
          <div>
            <p className="text-sm text-gray-600">With Notes</p>
            <p className="text-3xl font-bold text-yellow-600">
              {candidates.filter((c) => c.recruiter_notes).length}
            </p>
          </div>
        </div>
      </Card>

      {/* Search */}
      <div>
        <input
          type="text"
          placeholder="Search by candidate name or ID..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>

      {/* Candidates List */}
      {loading || loadingNames ? (
        <div className="space-y-4">
          {[...Array(5)].map((_, i) => (
            <Card key={i} className="animate-pulse">
              <div className="h-12 bg-gray-300 rounded"></div>
            </Card>
          ))}
        </div>
      ) : filteredCandidates.length > 0 ? (
        <div className="space-y-3">
          {filteredCandidates.map((candidate: ShortlistListItem) => (
            <CandidateListItem
              key={candidate.candidate_id}
              candidate={candidate}
              candidateName={candidateNames[candidate.candidate_id] || candidate.candidate_id}
              onSelect={handleCandidateClick}
            />
          ))}
        </div>
      ) : (
        <Card className="text-center py-12">
          <p className="text-gray-500">No candidates found</p>
        </Card>
      )}
    </div>
  );
};

interface CandidateDetailViewProps {
  candidate: CandidateDetail;
  onBack: () => void;
  jobId: string;
}

interface CandidateListItemProps {
  candidate: ShortlistListItem;
  candidateName: string;
  onSelect: (id: string) => void;
}

const CandidateListItem: React.FC<CandidateListItemProps> = ({ candidate, candidateName, onSelect }) => {
  const dispatch = useAppDispatch();
  const [showNoteModal, setShowNoteModal] = useState(false);
  const [noteText, setNoteText] = useState('');
  const { selectedJob } = useAppSelector((state) => state.jobs);
  const { showToast } = useToast();

  const handleAddQuickNote = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!noteText.trim()) {
      showToast('Please enter a note', 'error');
      return;
    }
    try {
      if (!selectedJob) return;
      await dispatch(
        addNote({ jobId: selectedJob.job_id, candidateId: candidate.candidate_id, note: noteText })
      ).unwrap();
      showToast('Note added successfully', 'success');
      setNoteText('');
      setShowNoteModal(false);
    } catch {
      showToast('Failed to add note', 'error');
    }
  };

  return (
    <>
      <Card
        onClick={() => onSelect(candidate.candidate_id)}
        className="cursor-pointer hover:shadow-lg transition-shadow"
      >
        <div className="flex items-center justify-between gap-4">
          <div className="flex-1">
            <p className="font-semibold text-gray-900">{candidateName}</p>
            <p className="text-xs text-gray-500 mt-1">{candidate.candidate_id}</p>
            {candidate.recruiter_notes && (
              <p className="text-sm text-gray-600 mt-2 flex items-center gap-2">
                <Icon name="note" size="sm" />
                {candidate.recruiter_notes.substring(0, 80)}...
              </p>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={(e) => {
                e.stopPropagation();
                setShowNoteModal(!showNoteModal);
              }}
              className="p-2 text-blue-600 hover:bg-blue-100 rounded-lg transition-colors"
              title="Add note"
            >
              <Icon name="edit" size="md" />
            </button>
            {candidate.reviewed_by && (
              <Badge variant="primary" size="sm">
                <Icon name="check" size="sm" className="inline mr-1" /> Reviewed
              </Badge>
            )}
          </div>
        </div>

        {showNoteModal && (
          <div className="mt-3 pt-3 border-t border-gray-200 space-y-2">
            <textarea
              value={noteText}
              onChange={(e) => setNoteText(e.target.value)}
              placeholder="Add a note..."
              rows={2}
              onClick={(e) => e.stopPropagation()}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
            />
            <button
              onClick={handleAddQuickNote}
              className="w-full px-3 py-1 bg-blue-600 text-white rounded text-sm hover:bg-blue-700 transition-colors"
            >
              Save Note
            </button>
          </div>
        )}
      </Card>
    </>
  );
};

const CandidateDetailView: React.FC<CandidateDetailViewProps> = ({ candidate, onBack, jobId }) => {
  const { showToast } = useToast();
  const [noteText, setNoteText] = useState('');
  const [showNoteInput, setShowNoteInput] = useState(false);
  const dispatch = useAppDispatch();
  const { noteLoading } = useAppSelector((state) => state.shortlist);

  const handleAddNote = async () => {
    if (!noteText.trim()) {
      showToast('Please enter a note', 'error');
      return;
    }

    try {
      await dispatch(
        addNote({ jobId, candidateId: candidate.candidate_id, note: noteText })
      ).unwrap();
      showToast('Note added successfully', 'success');
      setNoteText('');
      setShowNoteInput(false);
    } catch (error: any) {
      showToast('Failed to add note', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <button
          onClick={onBack}
          className="flex items-center gap-2 text-blue-600 hover:text-blue-700 font-medium"
        >
          <Icon name="back" size="md" />
          Back to Shortlist
        </button>
        <div className="flex items-center gap-3">
          {candidate.contact_linkedin_url && (
            <a
              href={candidate.contact_linkedin_url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-blue-600 hover:text-blue-700"
              title="View LinkedIn Profile"
            >
              <Icon name="link" size="lg" />
            </a>
          )}
          <button
            onClick={() => setShowNoteInput(!showNoteInput)}
            className="text-blue-600 hover:text-blue-700"
            title="Add Note"
          >
            <Icon name="edit" size="lg" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-6">
        {/* Main Info */}
        <div className="lg:col-span-2 space-y-4">
          {/* Basic Info */}
          <Card>
            <div className="space-y-3">
              <div>
                <h1 className="text-2xl font-bold text-gray-900">{candidate.candidate_name}</h1>
                <p className="text-gray-600">{candidate.title}
                  
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 py-3 border-y border-gray-200 text-sm">
                <div>
                  <p className="text-xs text-gray-600">Location</p>
                  <p className="font-semibold">{candidate.location}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-600">Email</p>
                  <p className="font-semibold truncate">{candidate.candidate_email}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-600">Phone</p>
                  <p className="font-semibold">{candidate.contact_phone}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-600">LinkedIn</p>
                  {candidate.contact_linkedin_url ? (
                    <a href={candidate.contact_linkedin_url} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline text-xs">
                      View →
                    </a>
                  ) : (
                    <p className="text-gray-500 text-xs">Not provided</p>
                  )}
                </div>
              </div>

              <div className="max-h-24 overflow-y-auto">
                <h4 className="font-semibold text-sm text-gray-900 mb-1">Summary</h4>
                <p className="text-sm text-gray-700 line-clamp-4">{candidate.summary}</p>
              </div>
            </div>
          </Card>

          {/* Skills */}
          <Card>
            <h3 className="font-semibold text-gray-900 mb-3 text-sm">Skills</h3>
            <div className="space-y-2 max-h-32 overflow-y-auto">
              <div>
                <p className="text-xs text-gray-600 mb-1">Hard Skills</p>
                <div className="flex flex-wrap gap-1">
                  {candidate.hard_skills.slice(0, 8).map((skill) => (
                    <Badge key={skill} variant="primary" size="sm">
                      {skill}
                    </Badge>
                  ))}
                  {candidate.hard_skills.length > 8 && (
                    <Badge variant="primary" size="sm">+{candidate.hard_skills.length - 8}</Badge>
                  )}
                </div>
              </div>
              <div>
                <p className="text-xs text-gray-600 mb-1">Soft Skills</p>
                <div className="flex flex-wrap gap-1">
                  {candidate.soft_skills.slice(0, 8).map((skill) => (
                    <Badge key={skill} variant="secondary" size="sm">
                      {skill}
                    </Badge>
                  ))}
                  {candidate.soft_skills.length > 8 && (
                    <Badge variant="secondary" size="sm">+{candidate.soft_skills.length - 8}</Badge>
                  )}
                </div>
              </div>
            </div>
          </Card>

          {/* Experience - Limited */}
          {candidate.experience.length > 0 && (
            <Card>
              <h3 className="font-semibold text-gray-900 mb-3 text-sm">Experience</h3>
              <div className="space-y-2 max-h-24">
                {candidate.experience.slice(0, 2).map((exp) => (
                  <div key={exp.experience_id} className="pb-2 border-b border-gray-200 last:border-0">
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <p className="font-semibold text-sm text-gray-900">{exp.job_role}</p>
                        <p className="text-xs text-gray-600">{exp.company_name}</p>
                      </div>
                      <span className="text-xs text-gray-500">{exp.start_date}</span>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          )}

          {/* Education - Limited */}
          {candidate.education.length > 0 && (
            <Card>
              <h3 className="font-semibold text-gray-900 mb-2 text-sm">Education</h3>
              <div className="space-y-1 max-h-20 overflow-y-auto">
                {candidate.education.slice(0, 2).map((edu) => (
                  <div key={edu.education_id} className="text-sm">
                    <p className="font-semibold text-gray-900">{edu.degree}</p>
                    <p className="text-xs text-gray-600">{edu.course}</p>
                  </div>
                ))}
              </div>
            </Card>
          )}

          
        </div>

        {/* Scores & Notes */}
        <div className="col-span-1 space-y-4 w-80">
          {/* Scores */}
          <Card>
            <h3 className="font-semibold text-gray-900 mb-3 text-sm">Scores</h3>
            <div className="space-y-2">
              <ScoreItem label="Overall Score" value={candidate.aggregation_score} />
              <ScoreItem label="AI Score" value={candidate.ai_score} />
              <ScoreItem label="Skills Match" value={candidate.skill_match_score} />
              <ScoreItem label="Completion Score" value={candidate.completion_score} />
              <ScoreItem label="Rule-based Score" value={candidate.rule_based_score} />
            </div>
          </Card>
          {/* AI Explanation */}
          {candidate.ai_explanation && (
            <Card className="bg-blue-50 border-l-4 border-blue-500 max-h-32s">
              <div className="space-y-2">
                <h3 className="font-semibold text-gray-900 flex items-center gap-2 text-sm">
                  <Icon name="robot" size="md" /> AI Analysis
                </h3>
                <p className="text-sm text-gray-700 text-justify">{candidate.ai_explanation}</p>
              </div>
            </Card>
          )}

          {/* Existing Notes */}
          {candidate.recruiter_notes && (
            <Card className="bg-yellow-50 border-l-4 border-yellow-400">
              <h3 className="font-semibold text-gray-900 mb-2 flex items-center gap-2 text-sm">
                <Icon name="note" size="md" /> Notes
              </h3>
              <p className="text-gray-700 text-xs line-clamp-3">{candidate.recruiter_notes}</p>
            </Card>
          )}

          {/* Add Note */}
          <Card>
            <h3 className="font-semibold text-gray-900 mb-2 text-sm">Add Note</h3>
            {!showNoteInput ? (
              <button
                onClick={() => setShowNoteInput(true)}
                className="w-full px-3 py-2 text-sm text-blue-600 border border-blue-300 rounded hover:bg-blue-50 transition-colors flex items-center justify-center gap-2"
              >
                <Icon name="edit" size="sm" /> Add Note
              </button>
            ) : (
              <div className="space-y-2">
                <textarea
                  value={noteText}
                  onChange={(e) => setNoteText(e.target.value)}
                  placeholder="Enter notes..."
                  rows={2}
                  className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    onClick={handleAddNote}
                    disabled={noteLoading || !noteText.trim()}
                  >
                    Save
                  </Button>
                  <button
                    onClick={() => {
                      setShowNoteInput(false);
                      setNoteText('');
                    }}
                    className="px-2 py-1 text-sm text-gray-600 border border-gray-300 rounded hover:bg-gray-100"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
};

const ScoreItem: React.FC<{ label: string; value: number }> = ({ label, value }) => {
  const getScoreColor = (score: number) => {
    if (score >= 75) return 'text-green-600 bg-green-50';
    if (score >= 50) return 'text-yellow-600 bg-yellow-50';
    return 'text-red-600 bg-red-50';
  };

  const getScoreDescription = (label: string): string => {
    const descriptions: Record<string, string> = {
      'Overall Score': 'Combined score from all evaluation criteria',
      'AI Score': 'Score based on AI/ML analysis of candidate profile',
      'Skills Match': 'Match score against required and preferred skills',
      'Completion Score': 'Degree of completeness of resume/profile',
      'Rule-based Score': 'Score based on predefined hiring rules',
    };
    return descriptions[label] || 'Candidate scoring metric';
  };

  return (
    <Tooltip
      content={
        <div className="text-left">
          <p className="font-semibold">{label}</p>
          <p className="text-xs mt-1 opacity-90">{getScoreDescription(label)}</p>
          <p className="text-sm font-bold mt-2">Score: {formatNumber(value, 1)}</p>
        </div>
      }
      position="top"
    >
      <div className={`p-3 px-20 w-250 rounded-lg flex flex-col justify-center ${getScoreColor(value)}`}>
        <p className="text-xs text-gray-600 truncate">{label}</p>
        <p className="text-lg font-bold">{formatNumber(value, 1)}</p>
      </div>
    </Tooltip>
  );
};
