export type NavItem = {
  label: string;
  href: string;
};

export type FeatureItem = {
  title: string;
  description: string;
};

export type WorkflowStep = {
  title: string;
  description: string;
};

export const landingContent = {
  brand: "Attendly",
  navItems: [
    { label: "Features", href: "#features" },
    { label: "Flow", href: "#flow" },
    { label: "Security", href: "#security" },
  ] as NavItem[],
  hero: {
    badge: "University DevSecOps project",
    title: "QR attendance for the classroom",
    description:
      "Teachers open a session and show a QR code. Enrolled students sign in to check in, and teachers can review the attendance record.",
    primaryCta: { label: "Create account", href: "/register" },
    secondaryCta: { label: "Student Login", href: "/login" },
    statItems: [
      { label: "Check-in", value: "QR or manual" },
      { label: "Default code lifetime", value: "45 seconds" },
      { label: "Role Model", value: "Teacher / Student" },
    ],
  },
  features: [
    {
      title: "Live Session Controls",
      description:
        "Teachers can generate and refresh attendance QR tokens manually anytime from the dashboard.",
    },
    {
      title: "Duplicate Check-in Protection",
      description:
        "A student can only mark attendance once per session, with server-side validation on every scan.",
    },
    {
      title: "Audit-Friendly Logs",
      description:
        "Attendance records store session metadata and timestamps for reviewing check-ins.",
    },
  ] as FeatureItem[],
  workflow: [
    {
      title: "Create a class session",
      description:
        "Teacher starts attendance for a specific class and period from the teacher dashboard.",
    },
    {
      title: "Display rotating QR code",
      description:
        "The teacher can rotate the code when it expires. Rotation replaces the previous code.",
    },
    {
      title: "Scan and verify",
      description:
        "Students scan the code after login, and the server verifies token, account, and session rules.",
    },
  ] as WorkflowStep[],
  security: [
    "Short-lived QR tokens with expiration checks",
    "Role-based route and API authorization",
    "Verified email and administrator-assigned teacher access",
    "One attendance entry per student per session",
  ],
};
