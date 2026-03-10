import React, { useState, useCallback } from 'react';
import { useAppDispatch, useAppSelector } from '@hooks';
import { createJob } from '@redux/slices/jobsSlice';
import { setActiveView } from '@redux/slices/uiSlice';
import { useToast } from '@hooks';
import { Button } from '../Button';
import { Card } from '../Card';
import { Badge } from '../Badge';

interface CreateJobPayload {
  job_title: string;
  job_description: string;
  min_experience: number;
  max_experience: number;
  min_education_qualifications: string[];
  location_preference: string;
  job_type: string;
  required_skills: string[];
  preferred_skills: string[];
  no_of_candidates_required: number;
  created_by: string;
}

export const CreateJobView: React.FC = () => {
  const dispatch = useAppDispatch();
  const { createLoading } = useAppSelector((state) => state.jobs);
  const { recruiter } = useAppSelector((state) => state.auth);
  const { showToast } = useToast();

  const [formData, setFormData] = useState<CreateJobPayload>({
    job_title: '',
    job_description: '',
    min_experience: 0,
    max_experience: 5,
    min_education_qualifications: [],
    location_preference: '',
    job_type: 'Full-time',
    required_skills: [],
    preferred_skills: [],
    no_of_candidates_required: 1,
    created_by: recruiter?.id || '',
  });

  const [skillInput, setSkillInput] = useState('');
  const [prefSkillInput, setPrefSkillInput] = useState('');
  const [educationInput, setEducationInput] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  const educationOptions = ['B.E./B.Tech', 'BCA', 'MCA', 'M.Tech', 'B.Sc', 'M.Sc', 'Diploma'];
  const jobTypes = ['Full-time', 'Part-time', 'Contract', 'Freelance'];

  const validateForm = useCallback((): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.job_title.trim()) newErrors.job_title = 'Job title is required';
    if (!formData.job_description.trim()) newErrors.job_description = 'Job description is required';
    if (!formData.location_preference.trim()) newErrors.location_preference = 'Location is required';
    if (formData.required_skills.length === 0) newErrors.required_skills = 'At least one required skill is needed';
    if (formData.min_education_qualifications.length === 0) newErrors.min_education_qualifications = 'At least one education qualification is needed';
    if (formData.no_of_candidates_required < 1) newErrors.no_of_candidates_required = 'Number of candidates must be at least 1';
    if (formData.min_experience > formData.max_experience) newErrors.max_experience = 'Max experience must be >= min experience';

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }, [formData]);

  const handleAddSkill = (skillType: 'required_skills' | 'preferred_skills', input: string) => {
    if (!input.trim()) return;
    const skill = input.trim();
    const skills = formData[skillType];
    if (!skills.includes(skill) && skills.length < 50) {
      setFormData({ ...formData, [skillType]: [...skills, skill] });
      if (skillType === 'required_skills') setSkillInput('');
      else setPrefSkillInput('');
    }
  };

  const handleRemoveSkill = (skillType: 'required_skills' | 'preferred_skills', skillToRemove: string) => {
    setFormData({
      ...formData,
      [skillType]: formData[skillType].filter((s) => s !== skillToRemove),
    });
  };

  const handleAddEducation = (education: string) => {
    if (education && !formData.min_education_qualifications.includes(education)) {
      setFormData({
        ...formData,
        min_education_qualifications: [...formData.min_education_qualifications, education],
      });
      setEducationInput('');
    }
  };

  const handleRemoveEducation = (education: string) => {
    setFormData({
      ...formData,
      min_education_qualifications: formData.min_education_qualifications.filter((e) => e !== education),
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      showToast('Please fix the errors', 'error');
      return;
    }

    try {
      // Log the form data before sending
      console.log('Submitting job data:', formData);
      
      await dispatch(createJob(formData)).unwrap();
      showToast('Job created successfully', 'success');
      dispatch(setActiveView('job_list'));
    } catch (error: any) {
      // Log the full error for debugging
      console.error('Job creation error:', error);
      
      const errorMessage = 
        error?.response?.data?.detail ||
        error?.response?.data?.error ||
        error?.response?.data?.message ||
        error?.message ||
        'Failed to create job';
      
      showToast(errorMessage, 'error');
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto p-6">
      <div className="flex items-center gap-4">
        <button
          onClick={() => dispatch(setActiveView('job_list'))}
          className="text-blue-600 hover:text-blue-700 font-medium text-lg"
        >
          ← Back
        </button>
        <h1 className="text-3xl font-bold">Create New Job Post</h1>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Section 1: Basic Job Information */}
        <Card>
          <h2 className="text-xl font-semibold text-gray-900 mb-6">Job Information</h2>

          <div className="space-y-4">
            <div>
              <label className="block font-medium text-gray-900 mb-1">
                Job Title <span className="text-red-600">*</span>
              </label>
              <input
                type="text"
                value={formData.job_title}
                onChange={(e) => setFormData({ ...formData, job_title: e.target.value })}
                placeholder="e.g., Frontend Software Developer"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              {errors.job_title && <p className="text-red-600 text-sm mt-1">{errors.job_title}</p>}
            </div>

            <div>
              <label className="block font-medium text-gray-900 mb-1">
                Job Description <span className="text-red-600">*</span>
              </label>
              <textarea
                value={formData.job_description}
                onChange={(e) => setFormData({ ...formData, job_description: e.target.value })}
                placeholder="Describe the job responsibilities and requirements..."
                rows={5}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              {errors.job_description && <p className="text-red-600 text-sm mt-1">{errors.job_description}</p>}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block font-medium text-gray-900 mb-1">
                  Location <span className="text-red-600">*</span>
                </label>
                <input
                  type="text"
                  value={formData.location_preference}
                  onChange={(e) => setFormData({ ...formData, location_preference: e.target.value })}
                  placeholder="e.g., Bangalore"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                {errors.location_preference && <p className="text-red-600 text-sm mt-1">{errors.location_preference}</p>}
              </div>

              <div>
                <label className="block font-medium text-gray-900 mb-1">
                  Job Type <span className="text-red-600">*</span>
                </label>
                <select
                  value={formData.job_type}
                  onChange={(e) => setFormData({ ...formData, job_type: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  {jobTypes.map((type) => (
                    <option key={type} value={type}>{type}</option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block font-medium text-gray-900 mb-1">
                Number of Candidates <span className="text-red-600">*</span>
              </label>
              <input
                type="number"
                min="1"
                value={formData.no_of_candidates_required}
                onChange={(e) => setFormData({ ...formData, no_of_candidates_required: parseInt(e.target.value) || 1 })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              {errors.no_of_candidates_required && <p className="text-red-600 text-sm mt-1">{errors.no_of_candidates_required}</p>}
            </div>
          </div>
        </Card>

        {/* Section 2: Experience & Education */}
        <Card>
          <h2 className="text-xl font-semibold text-gray-900 mb-6">Experience & Qualifications</h2>

          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block font-medium text-gray-900 mb-1">Min Experience (years)</label>
                <input
                  type="number"
                  min="0"
                  value={formData.min_experience}
                  onChange={(e) => setFormData({ ...formData, min_experience: parseInt(e.target.value) || 0 })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block font-medium text-gray-900 mb-1">Max Experience (years)</label>
                <input
                  type="number"
                  min="0"
                  value={formData.max_experience}
                  onChange={(e) => setFormData({ ...formData, max_experience: parseInt(e.target.value) || 5 })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                {errors.max_experience && <p className="text-red-600 text-sm mt-1">{errors.max_experience}</p>}
              </div>
            </div>

            <div>
              <label className="block font-medium text-gray-900 mb-1">
                Education Qualifications <span className="text-red-600">*</span>
              </label>
              <div className="flex gap-2 mb-2">
                <select
                  value={educationInput}
                  onChange={(e) => setEducationInput(e.target.value)}
                  className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Select education...</option>
                  {educationOptions.map((edu) => (
                    <option key={edu} value={edu}>{edu}</option>
                  ))}
                </select>
                <Button size="sm" onClick={() => handleAddEducation(educationInput)}>
                  Add
                </Button>
              </div>
              <div className="flex flex-wrap gap-2">
                {formData.min_education_qualifications.map((edu) => (
                  <Badge key={edu} variant="primary" onRemove={() => handleRemoveEducation(edu)}>
                    {edu}
                  </Badge>
                ))}
              </div>
              {errors.min_education_qualifications && <p className="text-red-600 text-sm mt-1">{errors.min_education_qualifications}</p>}
            </div>
          </div>
        </Card>

        {/* Section 3: Skills */}
        <Card>
          <h2 className="text-xl font-semibold text-gray-900 mb-6">Skills</h2>

          <div className="space-y-6">
            <div>
              <label className="block font-medium text-gray-900 mb-2">
                Required Skills <span className="text-red-600">*</span>
              </label>
              <div className="flex gap-2 mb-2">
                <input
                  type="text"
                  value={skillInput}
                  onChange={(e) => setSkillInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ',') {
                      e.preventDefault();
                      handleAddSkill('required_skills', skillInput);
                    }
                  }}
                  placeholder="Type skill and press Enter or comma..."
                  className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <Button size="sm" onClick={() => handleAddSkill('required_skills', skillInput)}>
                  Add
                </Button>
              </div>
              <div className="flex flex-wrap gap-2">
                {formData.required_skills.map((skill) => (
                  <Badge key={skill} variant="primary" onRemove={() => handleRemoveSkill('required_skills', skill)}>
                    {skill}
                  </Badge>
                ))}
              </div>
              {errors.required_skills && <p className="text-red-600 text-sm mt-1">{errors.required_skills}</p>}
            </div>

            <div>
              <label className="block font-medium text-gray-900 mb-2">Preferred Skills</label>
              <div className="flex gap-2 mb-2">
                <input
                  type="text"
                  value={prefSkillInput}
                  onChange={(e) => setPrefSkillInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ',') {
                      e.preventDefault();
                      handleAddSkill('preferred_skills', prefSkillInput);
                    }
                  }}
                  placeholder="Type skill and press Enter or comma..."
                  className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <Button size="sm" onClick={() => handleAddSkill('preferred_skills', prefSkillInput)}>
                  Add
                </Button>
              </div>
              <div className="flex flex-wrap gap-2">
                {formData.preferred_skills.map((skill) => (
                  <Badge key={skill} variant="secondary" onRemove={() => handleRemoveSkill('preferred_skills', skill)}>
                    {skill}
                  </Badge>
                ))}
              </div>
            </div>
          </div>
        </Card>

        {/* Submit Button */}
        <div className="flex gap-3 justify-end pb-4">
          <Button variant="secondary" onClick={() => dispatch(setActiveView('job_list'))}>
            Cancel
          </Button>
          <Button variant="success" type="submit" disabled={createLoading}>
            {createLoading ? 'Creating...' : 'Create Job Post'}
          </Button>
        </div>
      </form>
    </div>
  );
};
