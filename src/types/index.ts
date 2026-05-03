export interface UserProfile {
  id: string;
  displayName: string;
  bio: string;
  photoUrl: string;
  publicId: string;
  customDomain?: string;
  isPublic: boolean;
  settings: {
    darkMode: boolean;
    theme: string;
  };
  cv: CVData;
}

export interface CVData {
  experiences: Experience[];
  education: Education[];
  projects: Project[];
  certifications?: Certification[];
  skills: string[];
}

export interface Certification {
  name: string;
  issuer: string;
  year: string;
}

export interface Project {
  title: string;
  description: string;
  link?: string;
}

export interface Experience {
  companyName: string;
  employerId?: string;
  title: string;
  period: string;
  description: string;
}

export interface Education {
  school: string;
  degree: string;
  year: string;
}

export interface Employer {
  id: string;
  name: string;
  website?: string;
  description?: string;
  logoUrl?: string;
}

export interface Review {
  id: string;
  reviewerId: string;
  reviewerName: string;
  rating: number;
  comment: string;
  timestamp: any;
  targetType: 'employer' | 'user';
  targetId: string;
}

export interface Interaction {
  id: string;
  profileId: string;
  authorId: string;
  authorName: string;
  text: string;
  timestamp: any;
}
