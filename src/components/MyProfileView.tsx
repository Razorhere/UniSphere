import { useState } from 'react';
import { Institution, PageRoute, ResourceItem, UserProfile } from '../data/campusData';
import { Avatar } from './Avatar';

interface MyProfileViewProps {
  currentUser: UserProfile;
  activeInstitution: Institution;
  resources: ResourceItem[];
  hasPendingVerification: boolean;
  onUpdateProfile: (updates: Partial<UserProfile>) => void;
  onRequestVerification: () => void;
  onNavigate: (route: PageRoute) => void;
}

export function MyProfileView({
  currentUser,
  activeInstitution,
  resources,
  hasPendingVerification,
  onUpdateProfile,
  onRequestVerification,
  onNavigate,
}: MyProfileViewProps) {
  const [editing, setEditing] = useState(false);
  const [nameDraft, setNameDraft] = useState(currentUser.name);
  const [departmentDraft, setDepartmentDraft] = useState(currentUser.department);
  const [yearDraft, setYearDraft] = useState(currentUser.currentYear);
  const [semesterDraft, setSemesterDraft] = useState(currentUser.semester);
  const [bioDraft, setBioDraft] = useState(currentUser.bio);
  const [skillsDraft, setSkillsDraft] = useState(currentUser.skills.join(', '));
  const [projectTitle, setProjectTitle] = useState('');
  const [projectTag, setProjectTag] = useState('CS-501');
  const [projectDesc, setProjectDesc] = useState('');
  const [addingProject, setAddingProject] = useState(false);

  const myContributions = resources.filter((r) => r.uploaderUid === currentUser.id);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedSkills = skillsDraft
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const deptCodeMatch = departmentDraft.match(/\(([^)]+)\)/);
    const departmentCode = deptCodeMatch ? deptCodeMatch[1] : currentUser.departmentCode;
    onUpdateProfile({
      name: nameDraft.trim() || currentUser.name,
      department: departmentDraft.trim() || currentUser.department,
      departmentCode,
      currentYear: yearDraft,
      semester: semesterDraft,
      bio: bioDraft.trim() || currentUser.bio,
      skills: parsedSkills.length > 0 ? parsedSkills : currentUser.skills,
      subtitle: `${currentUser.program} ${departmentDraft.replace(/\s*\([^)]*\)/, '')} • ${yearDraft} (${semesterDraft.replace('Semester ', 'Sem ')}) • ${activeInstitution.shortName}`,
    });
    setEditing(false);
  };

  const handleAddProject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!projectTitle.trim()) return;
    const nextProjects = [
      ...currentUser.projects,
      {
        title: projectTitle.trim(),
        tag: projectTag.trim() || 'Project',
        description: projectDesc.trim() || 'Campus engineering project.',
      },
    ];
    onUpdateProfile({ projects: nextProjects });
    setProjectTitle('');
    setProjectDesc('');
    setAddingProject(false);
  };

  return (
    <main className="flex-1 p-gutter-md lg:p-gutter-xl pb-24 lg:pb-gutter-xl max-w-6xl w-full mx-auto flex flex-col gap-gutter-lg">
      {/* Own Profile Banner */}
      <article className="bg-light-surface border border-light-outline-variant rounded-md overflow-hidden shadow-sm">
        <div className="h-28 bg-navy-900 banner-navy" />
        <div className="p-gutter-lg flex flex-col sm:flex-row sm:items-end justify-between gap-gutter-md -mt-12">
          <div className="flex flex-col sm:flex-row sm:items-end gap-gutter-md">
            <Avatar
              src={currentUser.avatarUrl}
              name={currentUser.name}
              initials={currentUser.initials}
              className="w-24 h-24 rounded-full object-cover border-4 border-light-surface shadow-sm shrink-0"
              fallbackClassName="w-24 h-24 rounded-full bg-soft-blue border-4 border-light-surface text-navy-900 flex items-center justify-center font-headline text-headline-md shadow-sm shrink-0"
            />
            <div className="flex flex-col gap-gutter-xs pt-2">
              <div className="flex flex-wrap items-center gap-gutter-sm">
                <h1 className="font-headline text-headline-md text-navy-900">{currentUser.name}</h1>
                {currentUser.verified ? (
                  <span className="px-2.5 py-0.5 rounded-full bg-success-container text-on-success-container font-label text-label-md">
                    Verified • {activeInstitution.shortName}
                  </span>
                ) : hasPendingVerification ? (
                  <span className="px-2.5 py-0.5 rounded-full bg-warning-container text-on-warning-container font-label text-label-md">
                    Verification Pending
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={onRequestVerification}
                    className="px-2.5 py-0.5 rounded-full bg-soft-blue text-on-soft-blue hover:bg-light-primary hover:text-light-on-primary font-label text-label-md transition-colors"
                  >
                    Request verification
                  </button>
                )}
              </div>
              <p className="font-body text-body-md text-light-on-surface-variant">{currentUser.subtitle}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setNameDraft(currentUser.name);
              setDepartmentDraft(currentUser.department);
              setYearDraft(currentUser.currentYear);
              setSemesterDraft(currentUser.semester);
              setBioDraft(currentUser.bio);
              setSkillsDraft(currentUser.skills.join(', '));
              setEditing((v) => !v);
            }}
            className="inline-flex items-center gap-1.5 px-gutter-md py-2 rounded bg-light-primary text-light-on-primary hover:bg-navy-900 font-label text-label-lg shrink-0 transition-colors"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              {editing ? 'close' : 'edit'}
            </span>
            <span>{editing ? 'Close editor' : 'Edit profile'}</span>
          </button>
        </div>

        {editing && (
          <form
            onSubmit={handleSave}
            className="px-gutter-lg pb-gutter-lg pt-gutter-md border-t border-light-outline-variant bg-light-surface-container-low flex flex-col gap-gutter-md"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md text-navy-900">Full name</span>
                <input
                  type="text"
                  required
                  value={nameDraft}
                  onChange={(e) => setNameDraft(e.target.value)}
                  className="px-gutter-md py-2 rounded bg-light-surface border border-light-outline-variant text-body-md text-light-on-surface"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md text-navy-900">Department</span>
                <select
                  value={departmentDraft}
                  onChange={(e) => setDepartmentDraft(e.target.value)}
                  className="px-gutter-md py-2 rounded bg-light-surface border border-light-outline-variant text-body-md text-light-on-surface"
                >
                  <option>Computer Science &amp; Engineering (CSE)</option>
                  <option>Information Technology (IT)</option>
                  <option>Electronics &amp; Communication (ECE)</option>
                  <option>Electrical Engineering (EE)</option>
                  <option>Mechanical Engineering (ME)</option>
                </select>
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md text-navy-900">Current year</span>
                <select
                  value={yearDraft}
                  onChange={(e) => setYearDraft(e.target.value)}
                  className="px-gutter-md py-2 rounded bg-light-surface border border-light-outline-variant text-body-md text-light-on-surface"
                >
                  <option>1st Year</option>
                  <option>2nd Year</option>
                  <option>3rd Year</option>
                  <option>4th Year</option>
                </select>
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md text-navy-900">Semester</span>
                <select
                  value={semesterDraft}
                  onChange={(e) => setSemesterDraft(e.target.value)}
                  className="px-gutter-md py-2 rounded bg-light-surface border border-light-outline-variant text-body-md text-light-on-surface"
                >
                  <option>Semester 1</option>
                  <option>Semester 3</option>
                  <option>Semester 5</option>
                  <option>Semester 7</option>
                </select>
              </label>
            </div>

            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-navy-900">Bio &amp; Academic Focus</span>
              <textarea
                rows={3}
                value={bioDraft}
                onChange={(e) => setBioDraft(e.target.value)}
                className="px-gutter-md py-2 rounded bg-light-surface border border-light-outline-variant text-body-md text-light-on-surface focus:border-light-primary focus:outline-none"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-navy-900">Skills &amp; interests (comma-separated)</span>
              <input
                type="text"
                value={skillsDraft}
                onChange={(e) => setSkillsDraft(e.target.value)}
                className="px-gutter-md py-2 rounded bg-light-surface border border-light-outline-variant text-body-md text-light-on-surface focus:border-light-primary focus:outline-none"
              />
            </label>
            <div className="flex items-center justify-end gap-gutter-sm">
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="px-gutter-md py-2 rounded bg-light-surface border border-light-outline-variant text-navy-900 font-label text-label-md"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-gutter-md py-2 rounded bg-light-primary text-light-on-primary font-label text-label-md hover:bg-navy-900"
              >
                Save profile
              </button>
            </div>
          </form>
        )}
      </article>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg">
        <div className="lg:col-span-8 flex flex-col gap-gutter-lg">
          <article className="bg-light-surface border border-light-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-sm">
            <h2 className="font-title text-title-lg text-navy-900">Bio &amp; Academic Focus</h2>
            <p className="font-body text-body-md text-light-on-surface max-w-prose">{currentUser.bio}</p>
          </article>

          <article className="bg-light-surface border border-light-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between gap-gutter-sm">
              <h2 className="font-title text-title-lg text-navy-900">Projects</h2>
              <button
                type="button"
                onClick={() => setAddingProject((v) => !v)}
                className="text-light-primary font-label text-label-md hover:underline"
              >
                {addingProject ? 'Cancel' : '+ Add project'}
              </button>
            </div>

            {addingProject && (
              <form
                onSubmit={handleAddProject}
                className="p-gutter-md rounded bg-light-surface-container-low border border-light-outline-variant flex flex-col gap-gutter-sm"
              >
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-sm">
                  <input
                    type="text"
                    required
                    value={projectTitle}
                    onChange={(e) => setProjectTitle(e.target.value)}
                    placeholder="Project title"
                    className="sm:col-span-2 px-3 py-1.5 rounded bg-light-surface border border-light-outline-variant text-body-sm"
                  />
                  <input
                    type="text"
                    value={projectTag}
                    onChange={(e) => setProjectTag(e.target.value)}
                    placeholder="Tag (e.g. CS-503)"
                    className="px-3 py-1.5 rounded bg-light-surface border border-light-outline-variant text-body-sm"
                  />
                </div>
                <textarea
                  rows={2}
                  value={projectDesc}
                  onChange={(e) => setProjectDesc(e.target.value)}
                  placeholder="Short project summary..."
                  className="px-3 py-1.5 rounded bg-light-surface border border-light-outline-variant text-body-sm"
                />
                <div className="flex justify-end">
                  <button
                    type="submit"
                    className="px-3 py-1.5 rounded bg-light-primary text-light-on-primary font-label text-label-md"
                  >
                    Save project
                  </button>
                </div>
              </form>
            )}

            {currentUser.projects.length === 0 ? (
              <p className="font-body text-body-sm text-light-on-surface-variant">
                No projects added yet.
              </p>
            ) : (
              <div className="flex flex-col divide-y divide-light-outline-variant">
                {currentUser.projects.map((proj, idx) => (
                  <div key={`${proj.title}-${idx}`} className="py-3 first:pt-0 last:pb-0 flex flex-col gap-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-title text-title-sm text-navy-900">{proj.title}</span>
                      <span className="px-2 py-0.5 rounded-full bg-soft-blue text-on-soft-blue font-label text-label-sm">
                        {proj.tag}
                      </span>
                    </div>
                    <p className="font-body text-body-sm text-light-on-surface-variant">{proj.description}</p>
                  </div>
                ))}
              </div>
            )}
          </article>

          <article className="bg-light-surface border border-light-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between gap-gutter-sm">
              <h2 className="font-title text-title-lg text-navy-900">Uploaded resources &amp; contributions</h2>
              <button
                type="button"
                onClick={() => onNavigate('resources')}
                className="text-light-primary font-label text-label-md hover:underline"
              >
                Open library →
              </button>
            </div>
            <div className="flex flex-col gap-gutter-sm">
              {myContributions.length === 0 ? (
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  No uploaded resources yet.
                </p>
              ) : (
                myContributions.map((res) => (
                  <button
                    key={res.id}
                    type="button"
                    onClick={() => onNavigate('resources')}
                    className="p-3 rounded bg-light-surface-container-low border border-light-outline-variant hover:border-light-primary flex items-center justify-between gap-gutter-sm text-left transition-colors"
                  >
                    <span className="font-title text-title-sm text-navy-900">{res.title}</span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full font-label text-label-md shrink-0 ${
                        res.statusVariant === 'success'
                          ? 'bg-success-container text-on-success-container'
                          : res.statusVariant === 'navy'
                            ? 'bg-navy-900 text-on-navy-900'
                            : 'bg-warning-container text-on-warning-container'
                      }`}
                    >
                      {res.statusLabel}
                    </span>
                  </button>
                ))
              )}
            </div>
          </article>
        </div>

        <div className="lg:col-span-4 flex flex-col gap-gutter-lg">
          <article className="bg-light-surface border border-light-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-sm">
            <h2 className="font-title text-title-md text-navy-900">Skills &amp; interests</h2>
            <div className="flex flex-wrap gap-gutter-xs">
              {currentUser.skills.map((skill) => (
                <span
                  key={skill}
                  className="px-2.5 py-1 rounded-full bg-soft-blue text-on-soft-blue font-label text-label-md"
                >
                  {skill}
                </span>
              ))}
            </div>
          </article>

          <article className="bg-light-surface border border-light-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-sm">
            <h2 className="font-title text-title-md text-navy-900">Workspace shortcuts</h2>
            <button
              type="button"
              onClick={() => onNavigate('onboarding')}
              className="px-3 py-2 rounded bg-light-surface-container-low border border-light-outline-variant hover:border-light-primary text-left font-label text-label-md text-navy-900 transition-colors"
            >
              Update academic details &amp; ID verification →
            </button>
            <button
              type="button"
              onClick={() => onNavigate('settings')}
              className="px-3 py-2 rounded bg-light-surface-container-low border border-light-outline-variant hover:border-light-primary text-left font-label text-label-md text-navy-900 transition-colors"
            >
              Appearance &amp; privacy settings →
            </button>
          </article>
        </div>
      </div>
    </main>
  );
}
