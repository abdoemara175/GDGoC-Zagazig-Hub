export const TRACKS = [
  // Technical Tracks (8) — names always stay in English
  { id: 'ai', name: 'AI', category: 'technical', color: '#4285F4', image: 'media/AI.jpg' },
  { id: 'backend', name: 'Backend', category: 'technical', color: '#34A853', image: 'media/Backend.jpg' },
  { id: 'cs50', name: 'CS50', category: 'technical', color: '#EA4335', image: 'media/CS50.jpg' },
  { id: 'cyber-security', name: 'Cyber Security', category: 'technical', color: '#EA4335', image: 'media/Cyber Security.jpg' },
  { id: 'flutter', name: 'Flutter', category: 'technical', color: '#4285F4', image: 'media/Flutter.jpg' },
  { id: 'frontend', name: 'Frontend', category: 'technical', color: '#FBBC04', image: 'media/Frontend.jpg' },
  { id: 'robotics', name: 'Robotics', category: 'technical', color: '#34A853', image: 'media/Robotics.jpg' },
  { id: 'ui-ux', name: 'UI-UX', category: 'technical', color: '#FBBC04', image: 'media/UI-UX.jpg' },

  // Managerial / Non-Technical Committees (9) — names always stay in English
  { id: 'bd', name: 'BD', category: 'committee', color: '#34A853', image: 'media/BD.jpg' },
  { id: 'branding', name: 'Branding', category: 'committee', color: '#EA4335', image: 'media/Branding.jpg' },
  { id: 'content', name: 'Content', category: 'committee', parent: 'branding', color: '#FBBC04', image: 'media/Content.jpg' },
  { id: 'graphic-design', name: 'Graphic Design', category: 'committee', parent: 'branding', color: '#EA4335', image: 'media/Graphic Design.jpg' },
  { id: 'hr', name: 'HR', category: 'committee', color: '#4285F4', image: 'media/HR.jpg' },
  { id: 'marketing', name: 'Marketing', category: 'committee', parent: 'branding', color: '#FBBC04', image: 'media/Marketing.jpg' },
  { id: 'network', name: 'Network', category: 'committee', color: '#34A853', image: 'media/Network.jpg' },
  { id: 'photography', name: 'Photography', category: 'committee', parent: 'branding', color: '#4285F4', image: 'media/Photography.jpg' },
  { id: 'video-editing', name: 'Video Editing', category: 'committee', parent: 'branding', color: '#EA4335', image: 'media/Video Editing.jpg' },
];

export const TRACK_MAP = Object.fromEntries(TRACKS.map((t) => [t.id, t]));
