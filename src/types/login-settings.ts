// src/types/login-settings.ts
export type LoginSettings = {
  title: string;
  description: string;
  backgroundUrl: string;
  bannerText: string;
  
  // Login page
  loginHeading: string;
  loginSubtext: string;
  
  // Feature cards
  feature1Title: string;
  feature1Desc: string;
  feature1Icon: string;
  
  feature2Title: string;
  feature2Desc: string;
  feature2Icon: string;
  
  feature3Title: string;
  feature3Desc: string;
  feature3Icon: string;
  
  // Register page
  registerHeading: string;
  registerSubtext: string;
  
  // Footer
  footerText: string;
  
  // Brand colors
  primaryColor: string;
  accentColor: string;
};